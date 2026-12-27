using System.Security.Claims;
using AmanHis.Api.Common;
using AmanHis.Api.Data;
using AmanHis.Api.Entities;
using AmanHis.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AmanHis.Api.Controllers;

public record AuthLoginRequest(string Username, string Password);
public record UpdateDeptFeeRequest(decimal DefaultFee, bool SyncDoctors = true);
public record UpdateRoleRoutesRequest(List<string> AllowedRoutes);

[ApiController]
[Route("api/v1/auth")]
public class AuthController(AmanHisDbContext db, JwtTokenService jwt, AuditService audit) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] AuthLoginRequest dto)
    {
        var key = dto.Username.Trim().ToLowerInvariant();
        var user = await db.SystemUsers.FirstOrDefaultAsync(u =>
            u.Email.ToLower() == key || u.Username.ToLower() == key);

        if (user is null || !PasswordHasher.Verify(dto.Password, user.PasswordHash))
            return Unauthorized(ApiResponse<object>.Fail("اسم المستخدم أو كلمة المرور غير صحيحة."));

        if (!user.IsActive)
            return StatusCode(403, ApiResponse<object>.Fail("هذا الحساب موقوف حالياً — يرجى مراجعة مدير النظام."));

        var (accessToken, refreshToken, expiresAt) = jwt.GenerateTokens(user);
        user.LastLogin = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
        audit.Log(user.FullName, user.RoleId, "المصادقة", "تسجيل دخول ناجح", $"دخول المستخدم {user.Username}", "security", "security", HttpContext.Connection.RemoteIpAddress?.ToString());
        await db.SaveChangesAsync();

        var initials = user.FullName.Length >= 2 ? user.FullName[..2] : user.Username[..Math.Min(2, user.Username.Length)];
        return Ok(ApiResponse<object>.Ok(new
        {
            accessToken,
            refreshToken,
            expiresAt = expiresAt.ToString("O"),
            user = new
            {
                id = user.Id,
                fullName = user.FullName,
                role = user.RoleId,
                departmentId = user.DepartmentId,
                avatarInitials = initials
            }
        }));
    }

    [HttpPost("logout")]
    [Authorize]
    public IActionResult Logout() => Ok(ApiResponse<object>.Ok(new { loggedOut = true }));

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        var user = await db.SystemUsers.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return Unauthorized(ApiResponse<object>.Fail("جلسة غير صالحة"));
        return Ok(ApiResponse<object>.Ok(new
        {
            id = user.Id,
            fullName = user.FullName,
            role = user.RoleId,
            departmentId = user.DepartmentId,
            avatarInitials = user.FullName[..Math.Min(2, user.FullName.Length)]
        }));
    }
}

[ApiController]
[Route("api/v1/users")]
[Authorize]
public class UsersController(AmanHisDbContext db, AuditService audit) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List() =>
        Ok(ApiResponse<List<SystemUser>>.Ok(await db.SystemUsers.OrderBy(u => u.FullName).ToListAsync()));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SystemUser dto)
    {
        if (await db.SystemUsers.AnyAsync(u => u.Email == dto.Email || u.Username == dto.Username))
            return Conflict(ApiResponse<object>.Fail("اسم المستخدم أو البريد الإلكتروني مسجل مسبقاً."));

        dto.Id = Guid.NewGuid().ToString("N");
        dto.PasswordHash = PasswordHasher.Hash("123456");
        dto.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd");
        db.SystemUsers.Add(dto);
        audit.Log(User.Identity?.Name ?? "Admin", "admin", "المستخدمون", "إضافة مستخدم", $"إنشاء حساب {dto.FullName} ({dto.RoleId})", "security", "security");
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<SystemUser>.Ok(dto));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] SystemUser dto)
    {
        var user = await db.SystemUsers.FindAsync(id);
        if (user is null) return NotFound(ApiResponse<object>.Fail("المستخدم غير موجود"));
        user.FullName = dto.FullName;
        user.Title = dto.Title;
        user.Phone = dto.Phone;
        user.RoleId = dto.RoleId;
        user.DepartmentId = dto.DepartmentId;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<SystemUser>.Ok(user));
    }

    [HttpPatch("{id}/toggle-active")]
    public async Task<IActionResult> ToggleActive(string id)
    {
        var user = await db.SystemUsers.FindAsync(id);
        if (user is null) return NotFound(ApiResponse<object>.Fail("المستخدم غير موجود"));
        user.IsActive = !user.IsActive;
        audit.Log(User.Identity?.Name ?? "Admin", "admin", "المستخدمون", "تغيير حالة حساب", $"{user.Username} → {(user.IsActive ? "نشط" : "موقوف")}", "security", "security");
        await db.SaveChangesAsync();
        return Ok(ApiResponse<SystemUser>.Ok(user));
    }

    [HttpPost("{id}/reset-password")]
    public async Task<IActionResult> ResetPassword(string id)
    {
        var user = await db.SystemUsers.FindAsync(id);
        if (user is null) return NotFound(ApiResponse<object>.Fail("المستخدم غير موجود"));
        var temp = $"Aman@{Random.Shared.Next(1000, 9999)}";
        user.PasswordHash = PasswordHasher.Hash(temp);
        audit.Log(User.Identity?.Name ?? "Admin", "admin", "المستخدمون", "إعادة تعيين كلمة المرور", user.Username, "security", "security");
        await db.SaveChangesAsync();
        return Ok(ApiResponse<object>.Ok(new { temporaryPassword = temp }));
    }
}

[ApiController]
[Route("api/v1/roles")]
[Authorize]
public class RolesController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List() =>
        Ok(ApiResponse<List<RoleDefinition>>.Ok(await db.Roles.ToListAsync()));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] RoleDefinition dto)
    {
        dto.Id = string.IsNullOrWhiteSpace(dto.Id) ? Guid.NewGuid().ToString("N") : dto.Id;
        dto.IsSystemRole = false;
        db.Roles.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<RoleDefinition>.Ok(dto));
    }

    [HttpPatch("{id}/permissions")]
    public async Task<IActionResult> UpdatePermissions(string id, [FromBody] RolePermissions perms)
    {
        var role = await db.Roles.FindAsync(id);
        if (role is null) return NotFound(ApiResponse<object>.Fail("الدور غير موجود"));
        role.Permissions = perms;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<RoleDefinition>.Ok(role));
    }

    [HttpPatch("{id}/routes")]
    public async Task<IActionResult> UpdateRoutes(string id, [FromBody] UpdateRoleRoutesRequest req)
    {
        var role = await db.Roles.FindAsync(id);
        if (role is null) return NotFound(ApiResponse<object>.Fail("الدور غير موجود"));
        role.AllowedRoutes = req.AllowedRoutes;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<RoleDefinition>.Ok(role));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var role = await db.Roles.FindAsync(id);
        if (role is null) return NotFound();
        if (role.IsSystemRole) return BadRequest(ApiResponse<object>.Fail("لا يمكن حذف دور أساسي بالنظام."));
        db.Roles.Remove(role);
        await db.SaveChangesAsync();
        return Ok(ApiResponse<object>.Ok(new { deleted = true }));
    }
}

[ApiController]
[Route("api/v1/departments")]
[Authorize]
public class DepartmentsController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List() =>
        Ok(ApiResponse<List<Department>>.Ok(await db.Departments.ToListAsync()));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Department dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        db.Departments.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<Department>.Ok(dto));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var dept = await db.Departments.FindAsync(id);
        if (dept is null) return NotFound();
        db.Departments.Remove(dept);
        await db.SaveChangesAsync();
        return Ok(ApiResponse<object>.Ok(new { deleted = true }));
    }

    [HttpPatch("{id}/fee")]
    public async Task<IActionResult> UpdateFee(string id, [FromBody] UpdateDeptFeeRequest req)
    {
        var dept = await db.Departments.FindAsync(id);
        if (dept is null) return NotFound();
        dept.DefaultFee = req.DefaultFee;
        if (req.SyncDoctors)
        {
            var docs = await db.Staff.Where(s => s.DepartmentId == id && s.Role == "doctor").ToListAsync();
            foreach (var d in docs) d.ConsultationFee = req.DefaultFee;
        }
        await db.SaveChangesAsync();
        return Ok(ApiResponse<Department>.Ok(dept));
    }
}

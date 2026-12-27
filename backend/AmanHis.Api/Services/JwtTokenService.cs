using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using AmanHis.Api.Entities;
using Microsoft.IdentityModel.Tokens;

namespace AmanHis.Api.Services;

public static class PasswordHasher
{
    public static string Hash(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return $"{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
    }

    public static bool Verify(string password, string stored)
    {
        var parts = stored.Split('.');
        if (parts.Length != 2) return false;
        var salt = Convert.FromBase64String(parts[0]);
        var expected = Convert.FromBase64String(parts[1]);
        var actual = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return CryptographicOperations.FixedTimeEquals(expected, actual);
    }
}

public class JwtTokenService(IConfiguration config)
{
    public (string AccessToken, string RefreshToken, DateTime ExpiresAt) GenerateTokens(SystemUser user)
    {
        var keyStr = config["Jwt:Key"] ?? "AmanElHayatHisSuperSecretProductionJwtKey2026!@#";
        var issuer = config["Jwt:Issuer"] ?? "AmanElHayatHIS";
        var audience = config["Jwt:Audience"] ?? "AmanElHayatHISClient";
        var expiresAt = DateTime.UtcNow.AddHours(12);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, user.RoleId),
            new("username", user.Username),
        };
        if (!string.IsNullOrEmpty(user.DepartmentId))
            claims.Add(new Claim("departmentId", user.DepartmentId));
        if (!string.IsNullOrEmpty(user.DoctorId))
            claims.Add(new Claim("doctorId", user.DoctorId));

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(keyStr));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: creds
        );

        var accessToken = new JwtSecurityTokenHandler().WriteToken(token);
        var refreshToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
        return (accessToken, refreshToken, expiresAt);
    }
}

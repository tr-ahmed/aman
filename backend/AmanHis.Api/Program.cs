using System.Text;
using System.Text.Json;
using AmanHis.Api.Common;
using AmanHis.Api.Data;
using AmanHis.Api.Hubs;
using AmanHis.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// 1. EF Core Code-First SQL Server
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Server=(localdb)\\MSSQLLocalDB;Database=AmanElHayatHisDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True";

builder.Services.AddDbContext<AmanHisDbContext>(options =>
    options.UseSqlServer(connectionString));

// 2. Domain Services
builder.Services.AddScoped<JwtTokenService>();
builder.Services.AddScoped<BillingEngineService>();
builder.Services.AddScoped<InventoryFefoService>();
builder.Services.AddScoped<AuditService>();

// 3. JWT Bearer Authentication
var jwtKey = builder.Configuration["Jwt:Key"] ?? "AmanElHayatHisSuperSecretProductionJwtKey2026!@#";
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "AmanElHayatHIS",
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "AmanElHayatHISClient",
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });
builder.Services.AddAuthorization();

// 4. Controllers + camelCase JSON + SignalR + CORS
builder.Services.AddControllers()
    .AddJsonOptions(opts =>
    {
        opts.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    });
builder.Services.AddSignalR();

builder.Services.AddCors(options =>
{
    options.AddPolicy("HisFrontendPolicy", policy =>
    {
        policy.WithOrigins(
                "http://localhost:3000",
                "https://aman-his.vercel.app"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// 5. Swagger / OpenAPI with JWT Bearer button
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Aman El-Hayat HIS — ASP.NET Core Web API",
        Version = "v1",
        Description = "Code-First EF Core SQL Server Hospital Information System API (23 Controllers)"
    });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Example: \"Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// Global Exception Handler returning uniform ApiResponse<object>
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        context.Response.StatusCode = 500;
        context.Response.ContentType = "application/json";
        var resp = ApiResponse<object>.Fail("حدث خطأ داخلي في الخادم — يرجى المحاولة لاحقاً.", traceId: context.TraceIdentifier);
        await context.Response.WriteAsJsonAsync(resp);
    });
});

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Aman El-Hayat HIS API v1");
    c.RoutePrefix = "swagger";
});

app.UseCors("HisFrontendPolicy");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<HospitalHub>("/hubs/hospital");
app.MapGet("/health", () => Results.Ok(new { status = "healthy", service = "AmanHis.Api", version = "1.0.0" }));

// Auto-apply migrations & seed initial hospital data on startup
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AmanHisDbContext>();
    await db.Database.MigrateAsync();
    await DbSeeder.SeedAsync(db);
}

app.Run();

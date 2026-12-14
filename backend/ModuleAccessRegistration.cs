using Prototype.Access;

public static class ModuleAccessRegistration
{
 public static void AddModuleAccess(this WebApplicationBuilder builder)
 {
  var profile=System.Text.Json.JsonSerializer.Deserialize<AccessModule>("""{"id":"oms","title":"Điều phối đơn hàng","loginPath":"/api/login","loginField":"username","logoutPath":"/api/logout","csrfPath":"","demoPassword":"LocalOms!2026","demoUsers":["admin","ops","ops2","checker","viewer","shopb"],"roles":["viewer","ops","checker"],"screens":[{"id":"orders","label":"Đơn hàng","href":"/","apiPrefixes":["/api/orders"]},{"id":"allocation","label":"Phân bổ","href":"/allocation","apiPrefixes":["/api/inventory"]},{"id":"catalog","label":"Danh mục","href":"/catalog","apiPrefixes":["/api/catalog","/api/mappings"]},{"id":"imports","label":"Nhập dữ liệu","href":"/imports","apiPrefixes":["/api/imports"]},{"id":"cases","label":"Ngoại lệ","href":"/cases","apiPrefixes":["/api/cases"]},{"id":"reports","label":"Báo cáo","href":"/reports","apiPrefixes":["/api/reports","/api/exports"]},{"id":"settings","label":"Cấu hình & lịch sử","href":"/settings","apiPrefixes":["/api/config","/api/settings","/api/audit"]}],"roleScreens":{"viewer":["orders","reports"],"ops":["orders","allocation","imports","cases","reports"],"checker":["orders","allocation","imports","cases","reports","settings"]},"rolePermissions":{}}""",new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web))!;
  builder.AddPrototypeAccess(profile,sp=>new Microsoft.Data.Sqlite.SqliteConnectionStringBuilder{DataSource=builder.Configuration["DataPath"]??System.IO.Path.Combine(builder.Environment.ContentRootPath,"data","nexus-oms.db")}.ToString());
 }
}

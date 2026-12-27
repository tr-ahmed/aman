using Microsoft.AspNetCore.SignalR;

namespace AmanHis.Api.Hubs;

/// <summary>
/// Real-time SignalR Hub for TV Queue Display, Code RRT / NEWS2 Critical Alerts, and Maintenance Tickets.
/// Endpoint: /hubs/hospital
/// </summary>
public class HospitalHub : Hub
{
    public async Task JoinDepartmentGroup(string departmentCode)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"dept:{departmentCode}");
    }

    public async Task BroadcastQueueCall(string queueNumber, string patientName, string clinicName, string roomNumber)
    {
        await Clients.All.SendAsync("QueueCalled", new { queueNumber, patientName, clinicName, roomNumber, calledAt = DateTime.UtcNow });
    }

    public async Task BroadcastCodeRrt(string patientName, string location, int news2Score)
    {
        await Clients.All.SendAsync("CodeRrtTriggered", new { patientName, location, news2Score, triggeredAt = DateTime.UtcNow });
    }
}

# Hiện toast Windows khi Claude Code dừng (Stop hook).
$ErrorActionPreference = 'Stop'
try {
    [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
    [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null

    $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
    $xml.LoadXml(@'
<toast>
  <visual>
    <binding template="ToastGeneric">
      <text>Claude Code</text>
      <text>Đã làm xong, quay lại xem kết quả nhé.</text>
    </binding>
  </visual>
  <audio src="ms-winsoundevent:Notification.Default" />
</toast>
'@)

    # Dùng AppId của Windows PowerShell để Windows chấp nhận hiển thị toast.
    $appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
    $toast = New-Object Windows.UI.Notifications.ToastNotification $xml
    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show($toast)
} catch {
    # Không để lỗi thông báo làm hỏng phiên làm việc.
    exit 0
}

$ErrorActionPreference = 'Stop'
$base = 'http://localhost:3200'
$s = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$tok = (Invoke-RestMethod -Uri "$base/api/csrf-token" -WebSession $s -Method Get).csrfToken
Write-Output "CSRF token fetched: $([bool]$tok)"
function Send-Req($label, $extra) {
  $h = @{ 'X-CSRF-Token' = $tok }
  foreach ($k in $extra.Keys) { $h[$k] = $extra[$k] }
  try {
    $r = Invoke-WebRequest -Uri "$base/api/listings" -Method Post -WebSession $s -Headers $h -ContentType 'application/json' -Body '{"title":"repro"}' -UseBasicParsing
    $code = $r.StatusCode; $body = $r.Content
  } catch {
    $code = [int]$_.Exception.Response.StatusCode
    $sr = New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())
    $body = $sr.ReadToEnd()
  }
  Write-Output "$label STATUS: $code"
  Write-Output "$label BODY: $body"
  Write-Output "$label has_stack_field: $($body -match '"stack"')"
}
Send-Req 'TEST_A' @{}
Send-Req 'TEST_B' @{ 'x-demo-mode' = 'true' }

# Abre la app del Guardian: si no esta en marcha, la arranca sin ventana, y luego abre el navegador.
#   abrir-guardian.cmd                  doble clic
#   abrir-guardian.cmd -Reiniciar       tras actualizar el codigo: cierra la que hay y abre la nueva
#   abrir-guardian.cmd -SinNavegador    solo la arranca
# (Sin tildes a proposito: Windows PowerShell lee mal los .ps1 con tildes si no llevan BOM.)
param([switch]$Reiniciar, [switch]$SinNavegador)
$ErrorActionPreference = "Stop"
$puerto = 4321
$url = "http://localhost:$puerto"
Set-Location $PSScriptRoot

# El proceso que escucha en el puerto, solo si es la app (cualquier otro programa no se toca)
function BuscarApp {
  $c = Get-NetTCPConnection -LocalPort $puerto -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $c) { return $null }
  $p = Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)"
  if ($p.CommandLine -notmatch "servidor\.ts") {
    Write-Host "Otro programa esta usando el puerto $puerto. Cierralo y vuelve a probar."
    exit 1
  }
  return $p
}

$app = BuscarApp
if ($app -and $Reiniciar) {
  Stop-Process -Id $app.ProcessId -Force
  Start-Sleep -Seconds 1
  $app = $null
}

if (-not $app) {
  if (-not (Test-Path "node_modules")) {
    Write-Host "Primera vez: instalando lo que necesita la app..."
    npm install
  }
  New-Item -ItemType Directory -Force "datos\cache" | Out-Null
  $node = (Get-Command node).Source
  # Se crea por WMI para que siga abierta aunque se cierre la ventana (o el programa) que la lanzo
  $orden = "cmd /c `"`"$node`" --import tsx src/app/servidor.ts > datos\cache\app.log 2>&1`""
  $oculta = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = [uint16]0 }
  $r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $orden; CurrentDirectory = "$PSScriptRoot"; ProcessStartupInformation = $oculta }
  if ($r.ReturnValue -ne 0) { Write-Host "No se ha podido arrancar la app (codigo $($r.ReturnValue))."; exit 1 }
  Write-Host "Abriendo la app del Guardian..."
  for ($i = 0; $i -lt 60 -and -not (BuscarApp); $i++) { Start-Sleep -Milliseconds 500 }
  if (-not (BuscarApp)) {
    Write-Host "La app no ha arrancado. Esto es lo que ha dicho:"
    Get-Content "datos\cache\app.log" -Tail 15
    exit 1
  }
}
if (-not $SinNavegador) { Start-Process $url }

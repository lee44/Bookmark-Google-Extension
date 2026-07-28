# Define Paths
$Source = "D:\Git\Python\SceneWhisper\app"
$Destination = "\\192.168.1.111\appdata\docker-compose-projects\SceneWhisper"

# If the destination is a mapped drive (like Z:), use this instead:
# $Destination = "Z:\appdata\docker-compose-projects\SceneWhisper"

# Define Exclusions
$ExcludeDirs = ".venv", "node_modules", ".git", "__pycache__", "videos", "logs", ".pytest_cache", ".vs", "dist", "build", "eggs", "parts", "sdist", "develop-eggs", "data", "hf-cache"

$RoboArgs = @(
    $Source, 
    $Destination, 
    "/E",           # Copy subdirectories (including empty ones)
    "/Z",           # Restartable mode (good for network hiccups)
    "/MIR",         # Mirror mode: Deletes files in destination that no longer exist in source
    "/XD", $ExcludeDirs, # eXclude Directories
    "/XF", "*.pyc",      # eXclude Files (optional: e.g., compiled python files)
    "/NP",          # No Progress (stops the screen from flickering with % numbers)
    "/R:3",         # Retry 3 times on failure
    "/W:5"          # Wait 5 seconds between retries
)

Write-Host "Building frontend..." -ForegroundColor Cyan
Push-Location "D:\Git\Python\SceneWhisper\app\frontend"
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Build failed! Aborting sync." -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

Write-Host "Starting Sync..." -ForegroundColor Cyan
robocopy @RoboArgs
Write-Host "Sync Complete!" -ForegroundColor Green
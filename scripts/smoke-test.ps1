# scripts/smoke-test.ps1
# EDUPROVA Production Smoke Test Suite

$ProdUrl = "https://eduprova.com" # Replace with your actual domain or ALB DNS
$ApiUrl = "$ProdUrl/api/v1"

Write-Host "🕵️ Starting Production Smoke Tests for $ProdUrl..." -ForegroundColor Cyan

function Test-Endpoint {
    param($Name, $Url)
    try {
        $response = Invoke-WebRequest -Uri $Url -Method Get -TimeoutSec 10 -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-Host "✅ $Name: PASSED (200 OK)" -ForegroundColor Green
            return $response.Content
        } else {
            Write-Host "❌ $Name: FAILED (Status: $($response.StatusCode))" -ForegroundColor Red
        }
    } catch {
        Write-Host "❌ $Name: FAILED (Error: $($_.Exception.Message))" -ForegroundColor Red
    }
    return $null
}

# 1. Frontend Accessibility
Test-Endpoint "Frontend Home" $ProdUrl

# 2. Backend Health API
$healthJson = Test-Endpoint "Backend Health API" "$ApiUrl/health"

if ($healthJson) {
    $health = $healthJson | ConvertFrom-Json
    if ($health.status -eq "ok") {
        Write-Host "   - Database: $($health.services.database)" -ForegroundColor Gray
        Write-Host "   - Redis: $($health.services.redis)" -ForegroundColor Gray
        Write-Host "   - Memory: $($health.services.memory)" -ForegroundColor Gray
    }
}

# 3. Swagger Docs (Visibility check)
Test-Endpoint "API Documentation" "$ApiUrl/docs"

Write-Host "`n🚀 Smoke Tests Complete." -ForegroundColor Cyan
Write-Host "Manual Verification Required:" -ForegroundColor Yellow
Write-Host "1. Log in to the dashboard and verify your session persists."
Write-Host "2. Send a chat message to verify WebSocket sync (Redis Adapter)."
Write-Host "3. Upload a profile picture to verify Cloudinary integration."

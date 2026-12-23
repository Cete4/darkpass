# Deploys the site to AWS Amplify (app "darkpass", us-east-2). Usage: ./deploy.ps1
$ErrorActionPreference = "Stop"
$appId = "d37d364fgqe89n"
$region = "us-east-2"
$stage = Join-Path $env:TEMP ("darkpass-stage-" + [Guid]::NewGuid().ToString("N"))
$zip = Join-Path $env:TEMP "darkpass-site.zip"

try {
  New-Item -ItemType Directory -Path $stage | Out-Null
  $rootFiles = "index.html", "privacy.html", "styles.css", "app.js", "config.js", "wordlist.js", "favicon.svg", "robots.txt", "ads.txt", "sitemap.xml", "llms.txt", "ai.json"
  foreach ($f in $rootFiles) {
    $src = Join-Path $PSScriptRoot $f
    if (Test-Path $src) {
      Copy-Item -Path $src -Destination (Join-Path $stage $f)
    }
  }
  foreach ($d in @("guides", "compare")) {
    $srcDir = Join-Path $PSScriptRoot $d
    if (Test-Path $srcDir) {
      Copy-Item -Path $srcDir -Destination (Join-Path $stage $d) -Recurse
    }
  }

  if (Test-Path $zip) { Remove-Item $zip -Force }
  # Windows tar writes zip entries with forward-slash paths, required for Linux Amplify subdirectories.
  Push-Location $stage
  try {
    & C:\Windows\System32\tar.exe -a -c -f $zip *
    if ($LASTEXITCODE -ne 0) { throw "tar.exe failed with exit code $LASTEXITCODE" }
  } finally {
    Pop-Location
  }

  $d = aws amplify create-deployment --app-id $appId --branch-name main --region $region --output json | ConvertFrom-Json
  Invoke-WebRequest -Uri $d.zipUploadUrl -Method Put -InFile $zip -ContentType "application/zip" -UseBasicParsing | Out-Null
  aws amplify start-deployment --app-id $appId --branch-name main --job-id $d.jobId --region $region --query "jobSummary.status" --output text
  Write-Host "Deployment $($d.jobId) started."
} finally {
  if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
}

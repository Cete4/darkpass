# Deploys the site to AWS Amplify (app "darkpass", us-east-2). Usage: ./deploy.ps1
$ErrorActionPreference = "Stop"
$appId = "d37d364fgqe89n"
$region = "us-east-2"
$zip = Join-Path $env:TEMP "darkpass-site.zip"
if (Test-Path $zip) { Remove-Item $zip }
$files = "index.html", "privacy.html", "styles.css", "app.js", "config.js", "wordlist.js", "favicon.svg", "robots.txt", "ads.txt", "sitemap.xml" | Where-Object { Test-Path (Join-Path $PSScriptRoot $_) } | ForEach-Object { Join-Path $PSScriptRoot $_ }
Compress-Archive -Path $files -DestinationPath $zip
$d = aws amplify create-deployment --app-id $appId --branch-name main --region $region --output json | ConvertFrom-Json
Invoke-WebRequest -Uri $d.zipUploadUrl -Method Put -InFile $zip -ContentType "application/zip" -UseBasicParsing | Out-Null
aws amplify start-deployment --app-id $appId --branch-name main --job-id $d.jobId --region $region --query "jobSummary.status" --output text
Write-Host "Deployment $($d.jobId) started."

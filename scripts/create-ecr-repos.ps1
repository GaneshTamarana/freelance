# scripts/create-ecr-repos.ps1
# This script creates the Amazon ECR repositories for EDUPROVA

$Region = "us-east-1" # Update this to your preferred AWS region

Write-Host "🚀 Initializing ECR Repository Creation in $Region..." -ForegroundColor Cyan

# Backend Repo
Write-Host "Creating 'eduprova-backend'..."
aws ecr create-repository --repository-name eduprova-backend --region $Region --image-scanning-configuration scanOnPush=true --encryption-configuration encryptionType=AES256

# Frontend Repo
Write-Host "Creating 'eduprova-frontend'..."
aws ecr create-repository --repository-name eduprova-frontend --region $Region --image-scanning-configuration scanOnPush=true --encryption-configuration encryptionType=AES256

Write-Host "✅ Day 1: ECR Repositories Ready." -ForegroundColor Green
Write-Host "Next Step: Configure GitHub Secrets (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY) to enable CI/CD push." -ForegroundColor Yellow

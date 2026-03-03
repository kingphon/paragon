# QuestLog Deployment Guide

GCP Spot VM + k3s + Cloudflare + GitHub Actions CI/CD

## Architecture Overview

```
User → Cloudflare (SSL + CDN + DDoS) → GCP Spot VM (k3s) → QuestLog Pod
                                                           ↓
                                              Supabase (managed Postgres + Auth)
```

| Component | Service | Why |
|-----------|---------|-----|
| Proxy / SSL / CDN | Cloudflare (orange cloud) | Free SSL, DDoS protection, caches static assets, hides VM IP |
| Compute | GCP Spot VM + k3s | Full Kubernetes for ~$3-6/mo. Spot = 60-90% cheaper than on-demand. k3s is lightweight but real K8s |
| Secrets | GCP Secret Manager | Secrets never in code/images. K8s can pull them at deploy time |
| Registry | Artifact Registry | Docker images stored in same GCP region as VM. Fast pulls, no egress cost |
| Database | Supabase (external) | Already set up from dev. Managed Postgres + Auth. Free tier covers solo use |

---

## Step 0: Prerequisites

```bash
# Install locally
brew install google-cloud-sdk kubectl helm
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

---

## Step 1: Create Artifact Registry

**Why:** Stores your Docker images in GCP. Faster than Docker Hub, no rate limits, same-region pulls are free.

```bash
# Enable API
gcloud services enable artifactregistry.googleapis.com

# Create repo
gcloud artifacts repositories create questlog \
  --repository-format=docker \
  --location=asia-southeast1 \
  --description="QuestLog container images"

# Configure Docker auth
gcloud auth configure-docker asia-southeast1-docker.pkg.dev
```

---

## Step 2: Create GCP Spot VM with k3s

**Why:** Spot VMs cost 60-90% less. k3s is a production-grade lightweight Kubernetes that runs on a single node. If the VM gets preempted, k3s auto-restarts your pods.

```bash
# Create VM (e2-small = 2 vCPU, 2GB RAM, enough for QuestLog)
gcloud compute instances create questlog-node \
  --zone=asia-southeast1-b \
  --machine-type=e2-small \
  --provisioning-model=SPOT \
  --instance-termination-action=STOP \
  --maintenance-policy=TERMINATE \
  --image-family=ubuntu-2404-lts-amd64 \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=20GB \
  --tags=http-server,https-server

# Allow HTTP/HTTPS
gcloud compute firewall-rules create allow-http \
  --allow=tcp:80,tcp:443 \
  --target-tags=http-server,https-server \
  --source-ranges=0.0.0.0/0

# SSH in
gcloud compute ssh questlog-node --zone=asia-southeast1-b
```

### On the VM: Install k3s

```bash
# Install k3s (disables traefik, we use Cloudflare instead)
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="--disable=traefik" sh -

# Verify
sudo k3s kubectl get nodes

# Copy kubeconfig for local kubectl access (run on your local machine later)
sudo cat /etc/rancher/k3s/k3s.yaml
```

### On the VM: Install Artifact Registry auth

**Why:** k3s needs to pull images from your private Artifact Registry.

```bash
# Install gcloud CLI on VM
curl https://sdk.cloud.google.com | bash
exec -l $SHELL
gcloud init

# Create a service account for pulling images
gcloud iam service-accounts create k3s-puller \
  --display-name="k3s Image Puller"

gcloud artifacts repositories add-iam-policy-binding questlog \
  --location=asia-southeast1 \
  --member="serviceAccount:k3s-puller@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/artifactregistry.reader"

# Create key
gcloud iam service-accounts keys create /tmp/k3s-puller.json \
  --iam-account=k3s-puller@YOUR_PROJECT_ID.iam.gserviceaccount.com

# Create k8s secret for image pull
sudo k3s kubectl create secret docker-registry gcr-secret \
  --docker-server=asia-southeast1-docker.pkg.dev \
  --docker-username=_json_key \
  --docker-password="$(cat /tmp/k3s-puller.json)" \
  --docker-email=k3s-puller@YOUR_PROJECT_ID.iam.gserviceaccount.com

rm /tmp/k3s-puller.json
```

---

## Step 3: Store Secrets in GCP Secret Manager

**Why:** Secrets (DB passwords, API keys) should never be in your Dockerfile, env files, or git. Secret Manager encrypts them at rest and provides audit logs.

```bash
# Enable API
gcloud services enable secretmanager.googleapis.com

# Create secrets (one per env var)
echo -n "postgresql://..." | gcloud secrets create questlog-database-url --data-file=-
echo -n "https://xxx.supabase.co" | gcloud secrets create questlog-supabase-url --data-file=-
echo -n "eyJ..." | gcloud secrets create questlog-supabase-anon-key --data-file=-
echo -n "eyJ..." | gcloud secrets create questlog-supabase-service-role-key --data-file=-

# Grant VM service account access
gcloud secrets add-iam-policy-binding questlog-database-url \
  --member="serviceAccount:YOUR_COMPUTE_SA@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
# Repeat for each secret...
```

### Create k8s secrets from Secret Manager

**Why:** k3s needs secrets as Kubernetes Secret objects. Pull them from Secret Manager into the cluster.

```bash
# On the VM, create a script to sync secrets
cat > /opt/sync-secrets.sh << 'SCRIPT'
#!/bin/bash
DB_URL=$(gcloud secrets versions access latest --secret=questlog-database-url)
SUPA_URL=$(gcloud secrets versions access latest --secret=questlog-supabase-url)
SUPA_ANON=$(gcloud secrets versions access latest --secret=questlog-supabase-anon-key)
SUPA_SERVICE=$(gcloud secrets versions access latest --secret=questlog-supabase-service-role-key)

sudo k3s kubectl delete secret questlog-env --ignore-not-found
sudo k3s kubectl create secret generic questlog-env \
  --from-literal=DATABASE_URL="$DB_URL" \
  --from-literal=SUPABASE_URL="$SUPA_URL" \
  --from-literal=SUPABASE_ANON_KEY="$SUPA_ANON" \
  --from-literal=SUPABASE_SERVICE_ROLE_KEY="$SUPA_SERVICE" \
  --from-literal=CORS_ORIGIN="https://questlog.yourdomain.com"
SCRIPT

chmod +x /opt/sync-secrets.sh
/opt/sync-secrets.sh
```

---

## Step 4: Kubernetes Manifests

Create `k8s/` directory in your repo:

### k8s/deployment.yaml

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: questlog
  labels:
    app: questlog
spec:
  replicas: 1
  selector:
    matchLabels:
      app: questlog
  template:
    metadata:
      labels:
        app: questlog
    spec:
      imagePullSecrets:
        - name: gcr-secret
      containers:
        - name: questlog
          image: IMAGE_PLACEHOLDER
          ports:
            - containerPort: 3000
          envFrom:
            - secretRef:
                name: questlog-env
          env:
            - name: NODE_ENV
              value: "production"
            - name: PORT
              value: "3000"
          resources:
            requests:
              memory: "128Mi"
              cpu: "100m"
            limits:
              memory: "512Mi"
              cpu: "500m"
          readinessProbe:
            httpGet:
              path: /health
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /health
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 30
```

### k8s/service.yaml

```yaml
apiVersion: v1
kind: Service
metadata:
  name: questlog
spec:
  type: NodePort
  selector:
    app: questlog
  ports:
    - port: 80
      targetPort: 3000
      nodePort: 30080
```

**Why NodePort 30080:** Cloudflare will proxy to your VM IP:30080. No need for a LoadBalancer (which costs money on GCP).

---

## Step 5: Cloudflare Setup

**Why:** Cloudflare sits in front of your VM. It handles SSL (free), caches static assets (saves bandwidth), and hides your VM's real IP from attackers.

1. **Add your domain** to Cloudflare (change nameservers at registrar)

2. **DNS A record:**
   - Name: `questlog` (or `@` for root)
   - Content: your GCP VM external IP (`gcloud compute instances describe questlog-node --zone=asia-southeast1-b --format='get(networkInterfaces[0].accessConfigs[0].natIP)'`)
   - Proxy: **ON** (orange cloud) — this is critical, it enables CDN + SSL + protection

3. **SSL/TLS:** Full (strict) — Cloudflare handles the cert

4. **Page Rules (optional):**
   - `questlog.yourdomain.com/assets/*` → Cache Level: Cache Everything, Edge TTL: 1 month
   - This caches your Vite-built JS/CSS (they have content hashes so cache-busting is automatic)

5. **Cloudflare → Origin port:**
   Cloudflare connects to port 80 by default. Add an **Origin Rule** or use `iptables` on the VM:
   ```bash
   # On the VM: redirect port 80 → 30080 (k3s NodePort)
   sudo iptables -t nat -A PREROUTING -p tcp --dport 80 -j REDIRECT --to-port 30080
   sudo apt install iptables-persistent -y  # persist across reboots
   ```

---

## Step 6: GitHub Actions CI/CD

**Why:** On every push to `main`, automatically build the Docker image, push to Artifact Registry, and deploy to k3s via SSH.

### GitHub Secrets to set

| Secret | Value |
|--------|-------|
| `GCP_PROJECT_ID` | your GCP project ID |
| `GCP_SA_KEY` | Service account JSON key with `artifactregistry.writer` role |
| `VM_SSH_KEY` | Private SSH key to access the VM |
| `VM_IP` | External IP of your GCP VM |

### Create GCP service account for CI

```bash
gcloud iam service-accounts create github-deployer \
  --display-name="GitHub Actions Deployer"

# Grant Artifact Registry push
gcloud artifacts repositories add-iam-policy-binding questlog \
  --location=asia-southeast1 \
  --member="serviceAccount:github-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/artifactregistry.writer"

# Create key for GitHub
gcloud iam service-accounts keys create github-deployer.json \
  --iam-account=github-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com

cat github-deployer.json  # paste into GitHub Secret GCP_SA_KEY
rm github-deployer.json
```

### .github/workflows/deploy.yaml

```yaml
name: Deploy

on:
  push:
    branches: [main]

env:
  REGION: asia-southeast1
  REPO: questlog
  IMAGE: questlog-app

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Auth to GCP
        uses: google-github-actions/auth@v2
        with:
          credentials_json: ${{ secrets.GCP_SA_KEY }}

      - name: Configure Docker
        run: gcloud auth configure-docker ${{ env.REGION }}-docker.pkg.dev

      - name: Build & Push
        run: |
          IMAGE_URI="${{ env.REGION }}-docker.pkg.dev/${{ secrets.GCP_PROJECT_ID }}/${{ env.REPO }}/${{ env.IMAGE }}:${{ github.sha }}"
          docker build -t $IMAGE_URI .
          docker push $IMAGE_URI
          echo "IMAGE_URI=$IMAGE_URI" >> $GITHUB_ENV

      - name: Deploy to k3s
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VM_IP }}
          username: ${{ github.actor }}
          key: ${{ secrets.VM_SSH_KEY }}
          script: |
            IMAGE="${{ env.IMAGE_URI }}"
            sed "s|IMAGE_PLACEHOLDER|${IMAGE}|g" /opt/questlog/k8s/deployment.yaml | sudo k3s kubectl apply -f -
            sudo k3s kubectl apply -f /opt/questlog/k8s/service.yaml
            sudo k3s kubectl rollout status deployment/questlog --timeout=120s
```

### First-time setup on the VM

```bash
# Create directory for k8s manifests
sudo mkdir -p /opt/questlog/k8s

# Copy manifests (or git clone your repo)
# scp k8s/*.yaml your-vm:/opt/questlog/k8s/
```

---

## Step 7: Frontend Environment Variables

The Vite frontend needs env vars at **build time** (they're baked into the JS bundle). Add them as build args in CI:

Update the `Build & Push` step in your workflow:

```yaml
      - name: Build & Push
        run: |
          IMAGE_URI="${{ env.REGION }}-docker.pkg.dev/${{ secrets.GCP_PROJECT_ID }}/${{ env.REPO }}/${{ env.IMAGE }}:${{ github.sha }}"
          docker build \
            --build-arg VITE_API_URL=https://questlog.yourdomain.com \
            --build-arg VITE_SUPABASE_URL=${{ secrets.SUPABASE_URL }} \
            --build-arg VITE_SUPABASE_ANON_KEY=${{ secrets.SUPABASE_ANON_KEY }} \
            -t $IMAGE_URI .
          docker push $IMAGE_URI
          echo "IMAGE_URI=$IMAGE_URI" >> $GITHUB_ENV
```

Update the Dockerfile web-build stage to accept these:

```dockerfile
# In Stage 2 (web-build), before RUN bun run build:
ARG VITE_API_URL
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
```

---

## Step 8: Spot VM Preemption Recovery

**Why:** Spot VMs can be reclaimed by GCP with 30s notice. k3s handles pod restart automatically, but the VM itself needs to auto-start.

```bash
# Set VM to auto-restart after preemption
gcloud compute instances update questlog-node \
  --zone=asia-southeast1-b \
  --provisioning-model=SPOT \
  --instance-termination-action=STOP

# Create a startup script to ensure k3s is running
gcloud compute instances add-metadata questlog-node \
  --zone=asia-southeast1-b \
  --metadata=startup-script='#!/bin/bash
systemctl start k3s
# Re-apply iptables rule
iptables -t nat -C PREROUTING -p tcp --dport 80 -j REDIRECT --to-port 30080 2>/dev/null || \
iptables -t nat -A PREROUTING -p tcp --dport 80 -j REDIRECT --to-port 30080'
```

---

## Quick Reference

### Manual deploy
```bash
# Build locally
docker build -t asia-southeast1-docker.pkg.dev/PROJECT/questlog/questlog-app:latest .
docker push asia-southeast1-docker.pkg.dev/PROJECT/questlog/questlog-app:latest

# SSH and apply
gcloud compute ssh questlog-node --zone=asia-southeast1-b
sudo k3s kubectl set image deployment/questlog questlog=NEW_IMAGE_URI
```

### Check status
```bash
sudo k3s kubectl get pods
sudo k3s kubectl logs deployment/questlog
sudo k3s kubectl describe pod -l app=questlog
```

### Update secrets
```bash
# Update a secret in Secret Manager
echo -n "new-value" | gcloud secrets versions add questlog-database-url --data-file=-

# Re-sync to k3s
/opt/sync-secrets.sh

# Restart pods to pick up new secrets
sudo k3s kubectl rollout restart deployment/questlog
```

### Costs
| Service | Monthly Cost |
|---------|-------------|
| GCP e2-small Spot VM | ~$3-6 |
| Artifact Registry | ~$0.10 (storage) |
| Secret Manager | ~$0 (6 secrets, few accesses) |
| Cloudflare | $0 (free plan) |
| Supabase | $0 (free tier) |
| **Total** | **~$3-7/mo** |

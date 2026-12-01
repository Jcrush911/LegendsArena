# Oracle Cloud Always Free deployment

This repository can run on an Oracle Cloud Infrastructure (OCI) Always Free VM. The bootstrap script installs Node.js 22, the pinned pnpm version, builds the client and WebSocket server, stores runtime JSON data on the VM's persistent boot volume, and puts Caddy in front for HTTPS/WSS.

## Create only free resources

1. Create/sign in to one Oracle Cloud Free Tier account: https://www.oracle.com/cloud/free/
2. Choose a home region with available Always Free capacity. Do not upgrade to Pay As You Go.
3. Create an Ubuntu 24.04 ARM64 VM using `VM.Standard.A1.Flex`, set **2 OCPUs and 12 GB RAM total**, and make sure the shape is marked **Always Free Eligible**.
4. Assign a public IPv4 address and place the VM in a public subnet.
5. Add inbound TCP rules for ports **80** and **443** in the subnet security list or the VM's network security group. Keep SSH (22) restricted to your own IP if possible.
6. In the launch form's **Cloud-init / User data** field, paste the complete contents of [oracle-cloud-init.sh](./oracle-cloud-init.sh).
7. Launch the VM. Wait several minutes for cloud-init to finish.

If Oracle reports **Out of host capacity**, do not upgrade or choose a paid shape. Try another availability domain in the same home region or wait and retry.

## After launch

The script prints a hostname of the form `https://PUBLIC_IP.sslip.io`. Caddy obtains and renews its HTTPS certificate automatically. The game server listens locally on port 8787; only Caddy exposes it publicly.

The VM starts with `ALLOWED_ORIGINS` empty. This is deliberate: do not use `*`. After the Yandex Games build has a known iframe origin, add that exact origin to `/etc/legendsarena.env`, for example:

```ini
ALLOWED_ORIGINS=https://exact-yandex-iframe-origin
```

Then restart the service:

```bash
sudo systemctl restart legendsarena
```

Set the GitHub repository variable `GAME_SERVER_URL` to the public hostname, including `wss://`, after verifying HTTPS works. The frontend's HTTP API uses the same origin with `https://`.

## Important limitations

- OCI requires a payment card for identity verification during signup. Oracle says it may place a temporary authorization hold; it says the card is not charged unless the account is upgraded or paid resources are used. If you do not want to provide a card, stop at signup.
- Always Free A1 capacity is limited to 2 OCPUs and 12 GB RAM total in the home region. Capacity is not guaranteed.
- Oracle may reclaim an idle Always Free compute instance if CPU, network, and (for A1) memory usage all remain below its stated thresholds for seven days.
- The VM's boot volume is persistent, so `/var/lib/legendsarena` survives ordinary process restarts. Keep backups; this is not managed database storage.
- This is a demo deployment path, not production hardening. Before public launch, test two independent players, account persistence, origin restrictions, restart recovery, backups, and load.

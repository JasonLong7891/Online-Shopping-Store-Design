# Host YourStore on your old laptop

This guide puts the customer shop and the owner admin online from a laptop at home or in the store. It is written for a beginner, so follow the steps in order. Plan for 2 to 3 hours the first time.

**How it works.** The laptop runs everything in Docker: the database, both websites, and the FBR retry job. A free **Cloudflare Tunnel** gives the sites public `https://` links. It needs no router setup, no fixed IP, and no open ports. Drive 1 holds the live database, and drive 2 gets a backup every night.

> **Is a laptop good enough?** It is fine for testing and for a small store to start with. The battery acts as a built-in UPS during loadshedding. Before you depend on it for several stores, move to a small rented server. Nothing changes in the code, since the same Docker files run there.

---

## 0. What you need
| Item | Minimum | Better |
|---|---|---|
| Laptop | 64-bit CPU, **4 GB RAM**, 30 GB free disk | 8 GB RAM, SSD |
| Drive 1 (main data) | your 4 TB drive | |
| Drive 2 (backups) | your other 4 TB drive | |
| Internet | any stable connection (upload speed matters more than download) | fibre |
| Power | laptop battery | a small UPS for the **router** too, or the sites go offline during loadshedding even though the laptop stays on |
| Domain (optional) | none needed for testing | e.g. `yourstore.pk` (PKNIC) or a `.com` (about $10 a year) |
| Free accounts | none for testing | Cloudflare (free plan) for permanent links |

To check RAM on Windows, open Settings → System → About. On Linux, run `free -h`.

## 1. Choose the operating system
- **Option L (recommended): wipe the laptop and install Ubuntu Server 24.04 LTS.** It is lighter, more stable and uses less RAM. This is the best choice if the laptop has 4 GB of RAM or if it has no files you need. Follow **section 2L**.
- **Option W: keep Windows 10/11.** Docker Desktop runs on top of Windows, which needs about 2 GB more RAM. Use this if you want to keep Windows. Follow **section 2W**.

Both options then continue at **section 3**.

---

## 2L. Linux setup (Ubuntu Server)
### 2L.1 Install Ubuntu Server
1. On another computer, download **Ubuntu Server 24.04 LTS** from ubuntu.com/download/server. Write it to a USB stick of 8 GB or more with **balenaEtcher** or **Rufus**.
2. Plug the USB stick into the laptop. Turn it on and press the boot menu key (usually F12, F9, Esc or F2), then pick the USB stick.
3. Follow the installer:
   - Use the **laptop's internal disk** for Ubuntu. Do **not** pick the 4 TB drives.
   - Connect Wi-Fi or Ethernet. Ethernet is more reliable.
   - Make a user, for example `store`, with a strong password.
   - Tick **Install OpenSSH server**, so you can manage it from your main computer later.
4. Reboot, remove the USB stick and log in.

### 2L.2 Never sleep, even with the lid closed
```bash
sudo sed -i 's/^#\?HandleLidSwitch=.*/HandleLidSwitch=ignore/; s/^#\?HandleLidSwitchExternalPower=.*/HandleLidSwitchExternalPower=ignore/; s/^#\?HandleLidSwitchDocked=.*/HandleLidSwitchDocked=ignore/' /etc/systemd/logind.conf
sudo systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target
sudo systemctl restart systemd-logind
sudo timedatectl set-timezone Asia/Karachi
```

### 2L.3 Prepare the two 4 TB drives
> ⚠ Formatting **erases** a drive. Copy off anything you need first.

1. Plug in both drives and list them: `lsblk -o NAME,SIZE,MODEL,MOUNTPOINT`. The 4 TB drives show as about `3.6T`, for example `sdb` and `sdc`.
2. Format them, using **your** names in place of `sdb` and `sdc`:
   ```bash
   sudo parted /dev/sdb --script mklabel gpt mkpart data ext4 0% 100%
   sudo parted /dev/sdc --script mklabel gpt mkpart backup ext4 0% 100%
   sudo mkfs.ext4 -L yourstore-data /dev/sdb1
   sudo mkfs.ext4 -L yourstore-backup /dev/sdc1
   ```
3. Mount them at the same place after every reboot:
   ```bash
   sudo mkdir -p /srv/yourstore /mnt/backup
   echo 'LABEL=yourstore-data   /srv/yourstore ext4 defaults,nofail 0 2' | sudo tee -a /etc/fstab
   echo 'LABEL=yourstore-backup /mnt/backup    ext4 defaults,nofail 0 2' | sudo tee -a /etc/fstab
   sudo mount -a && df -h /srv/yourstore /mnt/backup
   ```
   Both should show about 3.6 TB.
4. Make Docker wait for drive 1 at boot, so the database never starts on the laptop disk by mistake:
   ```bash
   sudo mkdir -p /etc/systemd/system/docker.service.d
   printf '[Unit]\nRequiresMountsFor=/srv/yourstore\n' | sudo tee /etc/systemd/system/docker.service.d/wait-for-drive.conf
   sudo systemctl daemon-reload
   ```
   (Run this after installing Docker in the next step if the folder above doesn't exist yet.)

### 2L.4 Install Docker
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
```
Log out and in again, then check that `docker run --rm hello-world` prints "Hello from Docker!".

### 2L.5 Copy the code to the laptop
From the project files, copy `store-platform.zip` to the laptop with a USB stick or `scp`, then unzip it on the main drive:
```bash
sudo apt-get install -y unzip
sudo chown $USER /srv/yourstore
cd /srv/yourstore && unzip ~/store-platform.zip
cd /srv/yourstore/store-platform/deploy/laptop
```
Continue at **section 3**. Your folder is `/srv/yourstore/store-platform/deploy/laptop`.

---

## 2W. Windows setup
### 2W.1 Never sleep, even with the lid closed
1. Control Panel → Power Options → **Choose what closing the lid does**. Set it to **Do nothing** for both "On battery" and "Plugged in".
2. Settings → System → Power: set Screen and Sleep to **Never** when plugged in. On battery, set sleep to **Never** as well, so it keeps running through loadshedding.
3. Settings → Windows Update → Advanced options: set **active hours** to your store hours, so updates restart the laptop at night.
4. Settings → Time & language: set the time zone to **(UTC+05:00) Islamabad, Karachi**.

### 2W.2 Prepare the two 4 TB drives
1. Plug in both drives. Open **Disk Management**: right-click Start → Disk Management.
2. If a drive is new or empty, right-click it → New Simple Volume → NTFS. Give them clear names and letters:
   - **D: "YourStore Data"**: keep the code here.
   - **E: "YourStore Backup"**: backups go here.

   (On Windows the live database stays inside Docker on the laptop's disk, because that is faster and safer than a USB drive. The nightly backup on E: protects it.)

### 2W.3 Install Docker Desktop
1. Open PowerShell **as Administrator** and run `wsl --install`, then restart.
2. Download **Docker Desktop for Windows** from docker.com and install it with "Use WSL 2" ticked.
3. In Docker Desktop → Settings → General, tick **Start Docker Desktop when you sign in**.
4. For automatic recovery after a power cut, let Windows sign in by itself. Search "netplwiz", untick "Users must enter a user name and password", and only do this if the laptop stays in a safe place. Also set the BIOS option **"Power on when AC is connected"** if your laptop has one.
5. Check that `docker run --rm hello-world` works in PowerShell.

### 2W.4 Copy the code to the laptop
Copy `store-platform.zip` to `D:\` and unzip it (right-click → Extract All). Then open PowerShell:
```powershell
cd D:\store-platform\deploy\laptop
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned   # once, allows the helper scripts
```

---

## 3. Create the settings file (.env)
In the `deploy/laptop` folder, run the setup script:
- Linux: `./setup-env.sh`. When it asks for the database folder, type `/srv/yourstore/postgres` so the live database sits on drive 1.
- Windows: `.\setup-env.ps1`

Press Enter for the addresses if you don't have them yet. The script creates `.env` with strong random passwords.

**Keep `.env` private.** Anyone with it can open your database. The backup script stores a copy of it on drive 2.

## 4. Start everything
```bash
docker compose up -d --build
```
The first build takes 5 to 15 minutes. Then check:
```bash
docker compose ps
```
`db`, `shop`, `admin`, `solar` and `scheduler` should be **running**, and `migrate` should show **exited (0)**.

On the laptop itself, open http://localhost:3000 for the shop, http://localhost:3001 for the admin and http://localhost:3002 for the solar design site.

## 5. Load the sample data (for testing)
This creates 3 sample stores, 4 months of history and the test logins. It **wipes** the database, so use it only now, before real use.
- Linux: `./load-sample-data.sh`
- Windows: `.\load-sample-data.ps1`

Type `YES` when asked.

### Add new catalogue products to an existing database
When a new version adds products (for example the Computer parts section, or the extra ACs, ovens and water dispensers), run this after `docker compose up -d --build`. It only **adds** what is missing, with opening stock in every store, and never deletes sales, customers or installments. Running it twice is safe.
- Linux: `./add-new-products.sh`
- Windows: `.\add-new-products.ps1`

### Save product photos in your store (recommended after importing)
Product photos come from the shops the products were collected from. Your store now downloads each photo once, keeps a copy in its own database and shows it from your own site (addresses starting `/img`). That way photos still show if a shop later blocks other websites from using them, or blocks visitors from abroad. This happens automatically the first time a photo is viewed. To download them all at once and see which ones failed:
- Linux: `./download-images.sh` (Windows: `.\download-images.ps1`)
- It ends with a list of any website whose photos couldn't be downloaded. Those products show their category icon. Run it again later with `--retry`.

### Pull every product from other shops (web importer)
This reads the public product feeds of 13 shops: TechMatched, RB Tech N Games and BuyersPK for computer parts; M Abdullah Electronics, Surmawala, Al-Fatah Electronics, Friends Home and Powerhouse Express for phones, TVs and appliances; the Audionic and Zero Lifestyle audio stores; and the E-Lite, GFC Fans and Royal Fans brand stores. Together they list thousands of products, from graphics cards and SSDs to phones, LED TVs, earbuds, speakers, fridges, washing machines, ACs, air fryers, irons and fans. It adds the new products to your store with their photo, price and opening stock. It skips used, refurbished and open-box items, bundles and prebuilt PCs, out-of-stock items, and anything that isn't one of your categories.
- First see what it would add: `./import-web-products.sh --dry-run` (Windows: `.\import-web-products.ps1 --dry-run`)
- Then import: `./import-web-products.sh` (Windows: `.\import-web-products.ps1`). It takes a few minutes because it waits between requests. When it finishes it prints how many products each category has.
- Check the numbers any time: `./count-products.sh` (Windows: `.\count-products.ps1`). It lists every category with its product count and says which are still below the target (25 per category, 50 phones). The total also shows at the top of http://localhost:3000/shop.
- Optional: `--per-category 40` caps how many new products each category gets, `--source techmatched` reads one shop, and `--update-prices` refreshes prices of products added by earlier imports, and `--fix-categories` moves products added by earlier imports to the category the current rules give (run it once after updating if laptops showed up under SSD and storage).

Good to know:
- It reads each shop's robots.txt first and skips a shop that doesn't allow it. Several shops couldn't be included: Daraz and Umar Electronics (their robots.txt rules forbid it, and Umar now shows a bot check), AYS Online, PEL and M&S Electronics (they block automated requests), Japan Electronics and Bismillah Electronics (their logo is on every photo), and PriceOye, Shophive, Telemart, Naheed and others (no open product feed). The full list with reasons is at the top of `packages/db/src/web-sources.ts`.
- Prices are those shops' prices on the day you import. Set your own in the admin: open **Stock**, type the new price in the Price column and press Save. The "price source" link under each imported product opens the shop it came from.
- Photos load from those shops' websites. Before going live, use your own photos or check you're allowed to use theirs.
- To add another shop, edit `packages/db/src/web-sources.ts`. Any WooCommerce or Shopify shop works.

## 5S. Solar design site (localhost:3002)
A separate website for home solar, in the same style as the shop. Customers:
- add their appliances (or the units on their bill) at **/design** and get a system size in kW, with panel count, inverter, battery, roof space and monthly savings;
- open **/quote** for a full price list: panels, inverter and battery from your store when they're in stock, plus structure, cabling and protection, installation, transport and net billing paperwork. A **Buy the equipment in our store** button puts those products in the shop's cart;
- book a free site survey. Requests appear in the admin under **Customers → Solar requests**, where you can call the customer, open their exact quote, set a status and keep notes;
- read **News & guides** at /blog: net billing, NEPRA and budget decisions, government schemes, imports, prices and new inverters, each with links to its sources.

To fill the store's new **Solar** department (solar panels, solar inverters, solar batteries), run the web importer once (`./import-web-products.sh`). Until then, quotes use market rates and mark those lines "Estimate".

Things you may want to change:
- **Market rates** used when a product isn't in stock (price per watt, inverter and battery prices, structure, cabling, labour, transport, net billing): `SOLAR_RATES` in `packages/core/src/solar.ts`. Then `docker compose up -d --build`.
- **Blog posts**: `apps/solar/content/posts.ts`. Copy a post, give it a new `slug`, put it at the top of the list, then rebuild.
- **Phone number and service areas** on the site: `apps/solar/components/header.tsx` and `footer.tsx`.
- **On your own domain**: add a public hostname for `solar` → `solar:3000` (see Option B below), then set `SOLAR_URL=https://solar.yourstore.pk` in `.env` so the shop links to it. The solar site links back to the shop using your `SHOP_URL`.

## 6. Put it online
### Option A: quick test links (no account, 2 minutes)
```bash
docker compose --profile quick up -d
```
Then run `./show-links.sh` (Linux) or `.\show-links.ps1` (Windows). It prints two links like `https://random-words.trycloudflare.com`, one for the shop and one for the admin. Open them on your phone to test.
- The links **change every time the laptop or Docker restarts**. Run show-links again to get the new ones.
- These are for testing only. Cloudflare gives no uptime promise for them.

### Option B: permanent links on your own domain (free Cloudflare plan)
1. Buy a domain if you don't have one, for example `yourstore.pk` from a PKNIC-approved registrar, or a `.com` from Cloudflare Registrar.
2. Make a free account at **cloudflare.com** → **Add a domain** → choose the Free plan. Cloudflare shows two **nameservers**. Enter them at your domain registrar, and the change can take a few hours.
3. In the Cloudflare dashboard, open **Zero Trust** → **Networks** → **Tunnels** → **Create a tunnel** → choose **Cloudflared**, and name it `yourstore`.
4. On the "Install connector" screen, copy the long **token**, the text after `--token`. You don't need to install anything, because Docker runs the connector. Paste it into `.env`:
   ```
   TUNNEL_TOKEN=eyJh...your-long-token...
   ```
5. In the same tunnel, add **Public hostnames** (also called "Routes"):
   | Subdomain | Domain | Service type | URL |
   |---|---|---|---|
   | `shop` (or leave empty for the main domain) | yourstore.pk | HTTP | `shop:3000` |
   | `admin` | yourstore.pk | HTTP | `admin:3000` |
   | `solar` | yourstore.pk | HTTP | `solar:3000` |
6. In `.env`, set `SHOP_URL=https://shop.yourstore.pk`, `ADMIN_URL=https://admin.yourstore.pk` and `SOLAR_URL=https://solar.yourstore.pk`. Then start the tunnel. If the quick links were running, stop them first with `docker compose --profile quick down`.
   ```bash
   docker compose --profile tunnel up -d
   ```
   The tunnel shows **Healthy** in the Cloudflare dashboard, and your links work with HTTPS.
7. **Recommended:** add a second lock on the admin site, so only your staff can even reach the login page. In Zero Trust, go to **Access** → **Applications** → **Add** → Self-hosted → `admin.yourstore.pk` → policy "Emails" → your staff emails. Staff then get a one-time code by email before they see the admin login.

> Cloudflare's menu names move around from time to time. If a name above differs, look for "Tunnels" and "Public hostname" or "Routes".

## 7. Nightly backups to drive 2
### Linux
```bash
chmod +x backup.sh
./backup.sh /mnt/backup        # test it once now
crontab -e                     # add this line, then save:
30 2 * * * /srv/yourstore/store-platform/deploy/laptop/backup.sh /mnt/backup >> /srv/yourstore/backup.log 2>&1
```
### Windows
1. Test it once: `powershell -ExecutionPolicy Bypass -File D:\store-platform\deploy\laptop\backup.ps1 -Dest E:\`
2. Open **Task Scheduler** → Create Basic Task → name "YourStore backup" → Daily, 2:30 AM → Start a program:
   - Program: `powershell.exe`
   - Arguments: `-ExecutionPolicy Bypass -File D:\store-platform\deploy\laptop\backup.ps1 -Dest E:\`
   - Tick "Run whether user is logged on or not".

### What you get
- A file like `yourstore/store_2026-12-16_0230.dump` every night, kept for 30 days, plus a copy of `.env` next to it.
- On Linux, the script refuses to run if drive 2 is not plugged in, so backups never land on the laptop disk by mistake.
- **To restore:** run `./restore.sh <file>` or `.\restore.ps1 -File <file>`. Try a restore once in the first week, so you know it works.
- **Off-site copy:** both drives sit in the same building, so a fire or theft takes both. Once a week, copy the newest `.dump` file to Google Drive or a USB stick kept at home.

## 8. Final test checklist
Use the links from step 6 on your **phone** (mobile data, not Wi-Fi) to prove they work from outside.

**Shop.** Log in with mobile `03001234567`, password `customer1234`.
- [ ] Home page shows best sellers and categories
- [ ] Open a TV, move the down-payment slider. It cannot go below 30%.
- [ ] "Apply for this plan" → checkout → fill in CNIC and guarantor → pay with JazzCash (test mode) → receipt shows the FBR number and QR
- [ ] "My installments" shows the plan, and "Pay" records a payment

**Admin.**
| Login | Password | Check |
|---|---|---|
| owner@yourstore.pk | owner1234 | Overview numbers and chart; switch stores; P&L; Cameras (demo tiles) |
| sara@yourstore.pk | staff1234 | Manager: only Gulberg; can add expenses and vendor purchases |
| ayesha@yourstore.pk | staff1234 | Cashier: POS only for Gulberg; a discount over 5% is refused |

- [ ] POS: sell 2 items for cash → print receipt
- [ ] POS: installment sale for "Hira Malik" with a guarantor
- [ ] Expenses: add an expense; mark a monthly bill paid
- [ ] Restart the laptop, wait 3 minutes, and check that both sites come back by themselves. Option A links will have changed, so run show-links again.
- [ ] Pull the charger for 5 minutes. The sites should stay up while your router has power.
- [ ] Next morning: a backup file exists on drive 2

## 9. Before real customers use it
1. Log in as owner → **Staff & roles** → add your real staff, then **disable** the sample accounts.
2. When you're ready to start fresh, ask me for a clean "empty start" with your real stores and products. Do **not** run the sample-data script on live data.
3. Payments and FBR stay in **test mode** until you have PayFast merchant keys and FBR POS IDs.
4. Cameras need a small box in each store. That is a later step, and the camera wall shows demo tiles until then.

## 10. Everyday commands
Run these in the `deploy/laptop` folder.
| Task | Command |
|---|---|
| See status | `docker compose ps` |
| See errors | `docker compose logs --tail 100 admin` (or `shop`, `db`) |
| Restart everything | `docker compose restart` |
| Stop everything | `docker compose --profile quick --profile tunnel down` (your data is kept) |
| Install a new version | Replace the folder with the new zip, but **keep `deploy/laptop/.env`**. Then run `docker compose up -d --build`. |
| Free disk space | `docker system prune -f` |
| Count products per category | `./count-products.sh` (Windows: `.\count-products.ps1`) |
| Add products from other shops | `./import-web-products.sh` (Windows: `.\import-web-products.ps1`) |
| Save every product photo | `./download-images.sh` (Windows: `.\download-images.ps1`) |

## 11. Troubleshooting
- **The site doesn't open on localhost:** run `docker compose ps`. If `migrate` shows "exited (1)", read `docker compose logs migrate`.
- **Login does nothing:** use the https link or `localhost`. A plain `http://192.168…` address from another device won't keep you logged in, because cookies are HTTPS-only. For LAN testing only, you can add `COOKIE_SECURE=false` to `.env`.
- **Out of memory or very slow on 4 GB Windows:** close other programs, or switch to Ubuntu (Option L).
- **Quick link stopped working:** run show-links again. The address changed after a restart.
- **Tunnel shows "Down" in Cloudflare:** check the internet and run `docker compose --profile tunnel logs tunnel`.
- **A drive got unplugged (Linux):** plug it back in and run `sudo mount -a && docker compose restart db`.

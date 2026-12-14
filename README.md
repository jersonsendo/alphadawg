# Alpha Dawgs Veterinary Clinic

A veterinary clinic app with a React frontend written in JavaScript/JSX, a Spring Boot API (Java 25), and MySQL. XAMPP provides the MySQL server for local development.

## Run in a Codespace with XAMPP on Windows

Follow these steps in order. Keep the tunnel and app running while you use the site.

### 1. Start XAMPP MySQL

On your Windows computer, open **XAMPP Control Panel** and start **MySQL**. The app does not need XAMPP Apache or Tomcat.

If you have not changed the default XAMPP MySQL settings, the app uses database `vetclinic`, user `root`, and a blank password.

### 2. Open a private database tunnel

In Windows PowerShell, check that GitHub CLI is signed in and has Codespaces access:

```powershell
gh auth status
```

If `codespace` is not listed under token scopes, run:

```powershell
gh auth refresh -h github.com -s codespace
```

Find your Codespace name with `gh codespace list`, then start the tunnel. Replace `YOUR_CODESPACE_NAME` with the name shown:

```powershell
gh codespace ssh --codespace symmetrical-robot-97jwxxgw4j9r3prwg -- -N -R "3307:[::1]:3306"
```

Leave this PowerShell window open. The command may appear idle while the tunnel is connected. The `::1` address avoids a Windows VS Code listener that can intercept connections to `127.0.0.1:3306`. Do not expose MySQL port 3306 publicly.

### 3. Start the app

In the Codespace, select **Terminal → Run Task… → Run Vet Clinic Full Stack (Java 25)**. This builds the frontend and starts the backend.

Wait for Spring Boot to report that it started on port `8080`. A Maven `BUILD SUCCESS` message alone only confirms the build; the app must also finish starting.

### 4. Open the app

In VS Code, open the **Ports** tab and open port `8080`. To let another person test the app, change port visibility to **Public** and share its HTTPS link. This demo does not verify customer email ownership, and first-admin setup is public until an administrator exists. Use synthetic data only; anyone with a public link can reach the app.

The first account registered in an empty database becomes the administrator. Customer self-registration is available after the administrator has been set up. The administrator creates staff accounts from **Account & staff**.

## Run locally on Windows

If the app and XAMPP are both on the same Windows computer:

1. Install Java 25, Maven, Node.js 20+, and XAMPP.
2. Start **MySQL** in XAMPP.
3. From the project folder, install frontend dependencies and build the frontend:

   ```powershell
   npm --prefix frontend install
   npm --prefix frontend run build
   ```

4. Start the backend:

   ```powershell
   mvn spring-boot:run
   ```

5. Open [http://localhost:8080](http://localhost:8080).

If `mvn` is not recognized, install Maven or use the VS Code task after updating the Windows paths in `.vscode/tasks.json`.

## Frontend development

With the backend running, start Vite in another terminal:

```bash
npm --prefix frontend run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite forwards API requests to the backend on port `8080`.

## Troubleshooting

- **Database handshake or connection error:** make sure XAMPP MySQL is running and the PowerShell tunnel is still open. In a Codespace, the task connects to `127.0.0.1:3307`.
- **Page stays on “Checking your clinic account…”:** the backend cannot complete its database request. Check the backend terminal and tunnel.
- **Customer signup says “Please log in to continue”:** In phpMyAdmin, select `vetclinic`, open the **SQL** tab, and run the statement in `src/main/resources/db/manual/V8__allow_customer_role.sql`. Restart the app afterward. This updates older databases to allow the CUSTOMER role.
- **Port 8080 is already in use:** stop the previous Spring Boot run, then start the task again.
- **Maven says `BUILD SUCCESS`, but the app does not open:** look further up in the output for `APPLICATION FAILED TO START`. Maven can build successfully even when Spring Boot fails during startup.

## Tests

```bash
npm --prefix frontend test
npm --prefix frontend run build
mvn test
```

The frontend build writes files to `src/main/resources/static`. These files are generated from the source in `frontend/`.

## Deployment and data

The default settings are for local development, not production. For deployment, use the `prod` Spring profile, set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`, apply the ordered SQL migrations in `src/main/resources/db/manual/`, and configure HTTPS. Do not expose the development Codespace or database to real clinic data.

Database backup and safe restore scripts are in `scripts/`. Review their instructions before use; backup files contain sensitive data.

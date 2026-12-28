import share from "./api/share";
import express from "express";
import path from "path";
import "dotenv/config";
import contact from "./api/contact";
import reply from "./api/reply";
import sitemap from "./api/sitemap";

const app = express();
const port = Number(process.env.PORT) || 3001;
app.use(express.json({ limit: "64kb" }));

function route(handler: typeof contact) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    void handler(req, res).catch(next);
  };
}
app.all("/api/contact", route(contact));
app.all("/api/reply", route(reply));
app.get(["/api/sitemap", "/sitemap.xml"], route(sitemap));
app.use("/api", (_req, res) => { res.status(404).json({ error: "API tidak ditemukan." }); });
app.use((error: { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(error.status || 500).json({ error: "Permintaan gagal diproses." });
});

// Vite runs separately in development. Never proxy an API request back to this server.
if (process.env.NODE_ENV === "production") {
  const distPath = path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get(["/project/:id", "/certifications/:id?", "/about-me", "/terms-and-conditions", "/privacy-policy", "/cookie-settings"], (req, res, next) => {
    void share({ headers: req.headers, query: { route: req.path.slice(1).replace(/\/$/, "") } }, res).catch(next);
  });
  app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
}
app.listen(port, "0.0.0.0", () => console.log(`Server running on http://localhost:${port}`));

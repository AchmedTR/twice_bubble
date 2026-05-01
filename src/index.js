import { Hono } from "hono";
import { createNodeWebSocket } from "@hono/node-ws";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";

const app = new Hono();
const clients = new Map();

// Inisialisasi adapter WebSocket khusus untuk Node.js
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

// Menyajikan file static HTML sesuai format modul bawaan
app.use("/client", serveStatic({ path: "./public/index.html" }));
app.use("/logo.png", serveStatic({ path: "./public/logo.png" }));
app.use("/twice.jpg", serveStatic({ path: "./public/twice.jpg" }));
app.use("/nayeon.jpg", serveStatic({ path: "./public/nayeon.jpg" }));
app.use("/jeongyeon.jpg", serveStatic({ path: "./public/jeongyeon.jpg" }));
app.use("/momo.jpg", serveStatic({ path: "./public/momo.jpg" }));
app.use("/sana.jpg", serveStatic({ path: "./public/sana.jpg" }));
app.use("/jihyo.jpg", serveStatic({ path: "./public/jihyo.jpg" }));
app.use("/mina.jpg", serveStatic({ path: "./public/mina.jpg" }));
app.use("/dahyun.jpg", serveStatic({ path: "./public/dahyun.jpg" }));
app.use("/chaeyoung.jpg", serveStatic({ path: "./public/chaeyoung.jpg" }));
app.use("/tzuyu.jpg", serveStatic({ path: "./public/tzuyu.jpg" }));

app.get(
  "/ws",
  upgradeWebSocket(() => {
    return {
      onOpen(_, ws) {
        // Set default client data saat koneksi awal dibuka
        clients.set(ws.raw, {
          ws,
          username: "Anonymous",
          role: "FAN",
          room: "General", // Default room
        });
      },
      onMessage(event, ws) {
        const senderClient = clients.get(ws.raw);
        if (!senderClient) return;

        const data = JSON.parse(event.data);

        // Menangani saat user baru masuk dan memilih Role & Room
        if (data.type === "JOIN") {
          senderClient.username = data.username;
          senderClient.role = data.role;
          senderClient.room = data.room; // Menyimpan data Room
          
          console.log(`[${senderClient.room}] Client connected: ${senderClient.username} as ${senderClient.role}`);
          
          // Kirim notifikasi sistem ke user itu sendiri
          senderClient.ws.send(JSON.stringify({
            type: "SYSTEM",
            message: `Berhasil masuk ke Bubble ${senderClient.room} sebagai ${senderClient.role}.`
          }));
        }

        // Menangani pesan chat yang dikirim
        if (data.type === "CHAT") {
          const payload = JSON.stringify({
            type: "CHAT",
            sender: senderClient.username,
            role: senderClient.role,
            message: data.message
          });

          // Looping ke semua klien yang terhubung ke WebSocket server
          for (const [, client] of clients) {
            
            // FILTER 1: Pastikan penerima berada di ROOM yang sama dengan pengirim
            if (client.room === senderClient.room) {
              
              // FILTER 2: Terapkan logika hak akses Role (Idol vs Fan)
              if (senderClient.role === "IDOL") {
                // Jika IDOL yang mengirim, broadcast ke SEMUA orang di Room tersebut
                client.ws.send(payload);
              } else if (senderClient.role === "FAN") {
                // Jika FAN yang mengirim, hanya IDOL dan FAN itu sendiri di Room tersebut yang terima
                if (client.role === "IDOL" || client === senderClient) {
                  client.ws.send(payload);
                }
              }

            }
          }
        }
      },
      onClose(_, ws) {
        console.log("Client disconnected");
        clients.delete(ws.raw);
      },
    };
  })
);

// Konfigurasi server HTTP Node.js persis seperti di modul
const server = serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log(`Server Node.js berjalan di http://localhost:${info.port}`);
});

// Wajib: Inject WebSocket ke HTTP server Node.js
injectWebSocket(server);
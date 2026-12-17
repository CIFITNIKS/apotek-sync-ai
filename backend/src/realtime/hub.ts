import type { Response } from "express";

export class RealtimeHub {
  private readonly clients = new Set<Response>();

  connect(response: Response): void {
    response.status(200);
    response.set({
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Content-Type": "text/event-stream",
      "X-Accel-Buffering": "no",
    });
    response.flushHeaders();
    response.write(": connected\n\n");

    const heartbeat = setInterval(() => {
      if (response.destroyed) {
        response.end();
        return;
      }
      response.write(": heartbeat\n\n");
    }, 15_000);
    heartbeat.unref();
    this.clients.add(response);

    response.once("close", () => {
      clearInterval(heartbeat);
      this.clients.delete(response);
    });
  }

  publish(): void {
    for (const client of this.clients) {
      if (client.destroyed || client.writableEnded) {
        this.clients.delete(client);
        continue;
      }
      client.write("event: data-updated\ndata: {}\n\n");
    }
  }

  closeAll(): void {
    for (const client of this.clients) {
      client.end();
    }
    this.clients.clear();
  }
}

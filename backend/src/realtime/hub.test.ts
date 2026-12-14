import { EventEmitter } from "node:events";
import type { Response } from "express";
import { describe, expect, it } from "vitest";
import { RealtimeHub } from "./hub.js";

class TestResponse extends EventEmitter {
  destroyed = false;
  writableEnded = false;
  statusCode = 0;
  readonly writes: string[] = [];

  status(statusCode: number): this {
    this.statusCode = statusCode;
    return this;
  }

  set(): this {
    return this;
  }

  flushHeaders(): void {}

  write(chunk: string): boolean {
    this.writes.push(chunk);
    return true;
  }

  end(): this {
    this.writableEnded = true;
    this.emit("close");
    return this;
  }
}

describe("RealtimeHub", () => {
  it("broadcasts invalidations and closes connected clients", () => {
    const hub = new RealtimeHub();
    const response = new TestResponse();

    hub.connect(response as unknown as Response);
    hub.publish();

    expect(response.statusCode).toBe(200);
    expect(response.writes).toContain("event: data-updated\ndata: {}\n\n");

    hub.closeAll();
    expect(response.writableEnded).toBe(true);
  });
});

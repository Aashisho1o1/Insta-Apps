export interface ConciergeTool {
  name: string;
  description: string;
  run: () => object;
}

export class ConciergeBridge extends HTMLElement {
  tools: ConciergeTool[] = [];
  report!: (status: string) => void;
  #registration?: AbortController;

  connectedCallback() {
    void this.#register();
  }

  disconnectedCallback() {
    this.#registration?.abort();
    this.report("Off");
  }

  async #register() {
    const context = this.ownerDocument.modelContext;
    if (!context) return;

    const registration = new AbortController();
    this.#registration = registration;
    const { signal } = registration;
    this.report("Connecting…");

    try {
      for (const tool of this.tools) {
        await context.registerTool({
          name: tool.name,
          description: tool.description,
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
          execute: (_input, execution) => {
            signal.throwIfAborted();
            execution?.signal?.throwIfAborted();
            return tool.run();
          },
        }, { signal });
      }
      if (!signal.aborted) this.report("Ready");
    } catch (error) {
      if (signal.aborted) return;
      registration.abort();
      this.report("Registration failed");
      console.warn("Could not register Sidebar Concierge", error);
    }
  }
}

customElements.define("concierge-bridge", ConciergeBridge);

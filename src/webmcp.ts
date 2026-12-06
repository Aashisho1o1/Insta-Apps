export class ConciergeBridge extends HTMLElement {
  guide!: () => object;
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
      await context.registerTool({
        name: "guide_to_expand_group",
        description: "Help a Sidebar author open layer folders automatically. Checks the current map for group layers, then opens and focuses Expand group when it applies. The author operates the switch.",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: (_input, execution) => {
          signal.throwIfAborted();
          execution?.signal?.throwIfAborted();
          return this.guide();
        },
      }, { signal });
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

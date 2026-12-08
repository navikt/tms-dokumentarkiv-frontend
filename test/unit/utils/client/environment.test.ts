import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

declare const jsdom: { reconfigure: (settings: { url: string }) => void };

let defaultUrl: string;

beforeAll(() => {
  defaultUrl = window.location.href;
});

afterEach(() => {
  jsdom.reconfigure({ url: defaultUrl });
});

const environmentFor = async (url: string) => {
  jsdom.reconfigure({ url });
  vi.resetModules();
  const { getEnvironmentClientSide } = await import(
    "@src/utils/client/environment"
  );
  return getEnvironmentClientSide();
};

describe("getEnvironmentClientSide on staging hosts", () => {
  it("returns staging on the shared team host", async () => {
    expect(
      await environmentFor(
        "https://min-side-staging.ansatt.dev.nav.no/dokumentarkiv/nb",
      ),
    ).toBe("staging");
  });

  it("returns staging on an app specific ansatt host", async () => {
    expect(
      await environmentFor(
        "https://tms-dokumentarkiv-staging.ansatt.dev.nav.no/dokumentarkiv/nb",
      ),
    ).toBe("staging");
  });
});

describe("getEnvironmentClientSide on other ansatt hosts", () => {
  it("returns ansatt on the www host", async () => {
    expect(
      await environmentFor("https://www.ansatt.dev.nav.no/dokumentarkiv/nb"),
    ).toBe("ansatt");
  });

  it("returns prod when the host only ends with the same letters", async () => {
    expect(
      await environmentFor("https://notansatt.dev.nav.no/dokumentarkiv/nb"),
    ).toBe("prod");
  });
});

describe("getEnvironmentClientSide reads only the hostname", () => {
  it("returns prod for https://www.nav.no/dokumentarkiv/nb?x=localhost", async () => {
    expect(
      await environmentFor("https://www.nav.no/dokumentarkiv/nb?x=localhost"),
    ).toBe("prod");
  });

  it("returns prod for https://www.nav.no/dokumentarkiv/nb?x=intern.dev.nav.no", async () => {
    expect(
      await environmentFor(
        "https://www.nav.no/dokumentarkiv/nb?x=intern.dev.nav.no",
      ),
    ).toBe("prod");
  });

  it("returns prod for https://www.nav.no/dokumentarkiv/nb?retur=https://www.ansatt.dev.nav.no/a", async () => {
    expect(
      await environmentFor(
        "https://www.nav.no/dokumentarkiv/nb?retur=https://www.ansatt.dev.nav.no/a",
      ),
    ).toBe("prod");
  });

  it("returns dev for https://www.intern.dev.nav.no/dokumentarkiv/nb?x=localhost", async () => {
    expect(
      await environmentFor(
        "https://www.intern.dev.nav.no/dokumentarkiv/nb?x=localhost",
      ),
    ).toBe("dev");
  });

  it("returns ansatt for https://www.ansatt.dev.nav.no/dokumentarkiv/nb?x=intern.dev.nav.no", async () => {
    expect(
      await environmentFor(
        "https://www.ansatt.dev.nav.no/dokumentarkiv/nb?x=intern.dev.nav.no",
      ),
    ).toBe("ansatt");
  });

  it("returns local for http://127.0.0.1:4321/dokumentarkiv/nb", async () => {
    expect(await environmentFor("http://127.0.0.1:4321/dokumentarkiv/nb")).toBe(
      "local",
    );
  });

  it("returns prod for https://evilintern.dev.nav.no/dokumentarkiv/nb", async () => {
    expect(
      await environmentFor("https://evilintern.dev.nav.no/dokumentarkiv/nb"),
    ).toBe("prod");
  });

  it("returns prod for https://www.intern.dev.nav.no.evil.example/dokumentarkiv/nb", async () => {
    expect(
      await environmentFor(
        "https://www.intern.dev.nav.no.evil.example/dokumentarkiv/nb",
      ),
    ).toBe("prod");
  });

  it("returns prod for https://x.ansatt.dev.nav.no.evil.example/dokumentarkiv/nb", async () => {
    expect(
      await environmentFor(
        "https://x.ansatt.dev.nav.no.evil.example/dokumentarkiv/nb",
      ),
    ).toBe("prod");
  });

  it("returns staging for https://min-side-staging.ansatt.dev.nav.no/dokumentarkiv/nb?x=localhost", async () => {
    expect(
      await environmentFor(
        "https://min-side-staging.ansatt.dev.nav.no/dokumentarkiv/nb?x=localhost",
      ),
    ).toBe("staging");
  });

  it("returns local for http://localhost:4321/dokumentarkiv/nb", async () => {
    expect(await environmentFor("http://localhost:4321/dokumentarkiv/nb")).toBe(
      "local",
    );
  });

  it("returns dev for https://www.intern.dev.nav.no/dokumentarkiv/nb", async () => {
    expect(
      await environmentFor("https://www.intern.dev.nav.no/dokumentarkiv/nb"),
    ).toBe("dev");
  });

  it("returns dev for https://intern.dev.nav.no/dokumentarkiv/nb", async () => {
    expect(
      await environmentFor("https://intern.dev.nav.no/dokumentarkiv/nb"),
    ).toBe("dev");
  });

  it("returns ansatt for https://ansatt.dev.nav.no/dokumentarkiv/nb", async () => {
    expect(
      await environmentFor("https://ansatt.dev.nav.no/dokumentarkiv/nb"),
    ).toBe("ansatt");
  });

  it("returns prod for https://www.nav.no/dokumentarkiv/nb", async () => {
    expect(await environmentFor("https://www.nav.no/dokumentarkiv/nb")).toBe(
      "prod",
    );
  });

  it("returns prod for https://person.nav.no/dokumentarkiv/nb", async () => {
    expect(await environmentFor("https://person.nav.no/dokumentarkiv/nb")).toBe(
      "prod",
    );
  });
});

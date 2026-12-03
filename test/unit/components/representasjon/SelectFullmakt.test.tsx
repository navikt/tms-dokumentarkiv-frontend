import { text } from "@language/text";
import {
  getFullmaktForhold,
  getFullmaktInfoUrl,
  hasDigisosContentUrl,
  postUserUrl,
} from "@src/urls.client";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const logNavigere = vi.fn();
const logCustomEvent = vi.fn();
vi.mock("@utils/client/analytics", () => ({
  logNavigere: (...args: unknown[]) => logNavigere(...args),
  logCustomEvent: (...args: unknown[]) => logCustomEvent(...args),
}));

const swrData: Record<string, unknown> = {};
vi.mock("swr", () => ({
  default: (key: string) => ({
    data: swrData[key],
    error: undefined,
    isValidating: false,
    mutate: vi.fn(),
  }),
}));
vi.mock("swr/immutable", () => ({
  default: (key: string) => ({
    data: swrData[key],
    error: undefined,
    isLoading: false,
  }),
}));

import SelectFullmakt from "@src/components/representasjon/SelectFullmakt";

const fullmakter = {
  navn: "Ola Nordmann",
  ident: "11111111111",
  representerte: [
    { navn: "Kari Nordmann", ident: "22222222222", typer: ["Fullmakt"] },
  ],
};

const vergehaver = {
  navn: "Per Hansen",
  ident: "33333333333",
  typer: ["Verge"],
};

const begge = {
  navn: "Liv Larsen",
  ident: "44444444444",
  typer: ["Fullmakt", "Verge"],
};

const fetchMock = vi.fn();

describe("SelectFullmakt", () => {
  beforeEach(() => {
    swrData[hasDigisosContentUrl] = true;
    fetchMock.mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    logNavigere.mockReset();
    logCustomEvent.mockReset();
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    for (const key of Object.keys(swrData)) delete swrData[key];
  });

  it("should log navigere with the href for the sosialhjelp link without fullmakter", () => {
    swrData[getFullmaktForhold] = { ...fullmakter, representerte: [] };

    render(<SelectFullmakt language="nb" />);

    const link = screen.getByRole("link", {
      name: text.sosialhjelpLenketekst["nb"],
    });
    fireEvent.click(link);

    expect(logNavigere).toHaveBeenCalledTimes(1);
    expect(logNavigere).toHaveBeenCalledWith({
      komponent: "Lenke",
      kategori: "Sosialhjelp ingress",
      lenketekst: text.sosialhjelpLenketekst["nb"],
      destinasjon: link.getAttribute("href"),
    });
  });

  it("should log navigere with the href for the pdl fullmakt link", () => {
    swrData[getFullmaktForhold] = fullmakter;

    render(<SelectFullmakt language="nb" />);

    const link = screen.getByRole("link", {
      name: text.representasjonLenkeTekst["nb"],
    });
    fireEvent.click(link);

    expect(logNavigere).toHaveBeenCalledTimes(1);
    expect(logNavigere).toHaveBeenCalledWith({
      komponent: "Lenke",
      kategori: "Digital fullmakt innsynslenke",
      lenketekst: text.representasjonLenkeTekst["nb"],
      destinasjon: link.getAttribute("href"),
    });
  });

  it("should log navigere with the href for the sosialhjelp link when viewing a representert", () => {
    swrData[getFullmaktForhold] = fullmakter;
    swrData[getFullmaktInfoUrl] = {
      viserRepresentertesData: true,
      forholdstype: "Fullmakt",
      forholdstyper: ["Fullmakt"],
      representertNavn: "Kari Nordmann",
      representertIdent: "22222222222",
    };

    render(<SelectFullmakt language="nb" />);

    const link = screen.getByRole("link", {
      name: text.sosialhjelpLenketekst["nb"],
    });
    fireEvent.click(link);

    expect(logNavigere).toHaveBeenCalledWith({
      komponent: "Lenke",
      kategori: "Sosialhjelp ingress",
      lenketekst: text.sosialhjelpLenketekst["nb"],
      destinasjon: link.getAttribute("href"),
    });
  });

  it("should log a flat nedtrekksliste åpnet event without fnr or names", () => {
    swrData[getFullmaktForhold] = fullmakter;

    render(<SelectFullmakt language="nb" />);

    fireEvent.click(screen.getByRole("combobox"));

    expect(logCustomEvent).toHaveBeenCalledTimes(1);
    expect(logCustomEvent).toHaveBeenCalledWith("nedtrekksliste åpnet", {
      komponentId: "Nedtrekksliste",
      kontekst: "Representasjon",
    });
    expect(JSON.stringify(logCustomEvent.mock.calls)).not.toMatch(
      /11111111111|22222222222|Nordmann/,
    );
  });

  it("should list each representert once in the given order with the relation after the name", () => {
    swrData[getFullmaktForhold] = {
      ...fullmakter,
      representerte: [begge, ...fullmakter.representerte, vergehaver],
    };

    render(<SelectFullmakt language="nb" />);

    const options = screen.getAllByRole("option").map((o) => o.textContent);

    expect(options).toEqual([
      "Ola Nordmann (Deg)",
      "Liv Larsen (fullmakt og vergemål)",
      "Kari Nordmann (fullmakt)",
      "Per Hansen (vergemål)",
    ]);
  });

  it("should show the relation in the selected language", () => {
    swrData[getFullmaktForhold] = {
      ...fullmakter,
      representerte: [...fullmakter.representerte, vergehaver, begge],
    };

    const { unmount } = render(<SelectFullmakt language="nn" />);

    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Ola Nordmann (Deg)",
      "Kari Nordmann (fullmakt)",
      "Per Hansen (verjemål)",
      "Liv Larsen (fullmakt og verjemål)",
    ]);

    unmount();
    render(<SelectFullmakt language="en" />);

    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Ola Nordmann (You)",
      "Kari Nordmann (power of attorney)",
      "Per Hansen (guardianship)",
      "Liv Larsen (power of attorney and guardianship)",
    ]);
  });

  it("should show the nedtrekksliste without the fullmakt link for a user with only vergemål", () => {
    swrData[getFullmaktForhold] = {
      ...fullmakter,
      representerte: [vergehaver],
    };

    render(<SelectFullmakt language="nb" />);

    expect(
      screen.getByRole("option", { name: "Per Hansen (vergemål)" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: text.representasjonLenkeTekst["nb"] }),
    ).not.toBeInTheDocument();
  });

  it("should show the fullmakt link when only some representerte have fullmakt", () => {
    swrData[getFullmaktForhold] = {
      ...fullmakter,
      representerte: [...fullmakter.representerte, vergehaver],
    };

    render(<SelectFullmakt language="nb" />);

    expect(
      screen.getByRole("link", { name: text.representasjonLenkeTekst["nb"] }),
    ).toBeInTheDocument();
  });

  it("should show the fullmakt link when a representert has both fullmakt and vergemål", () => {
    swrData[getFullmaktForhold] = { ...fullmakter, representerte: [begge] };

    render(<SelectFullmakt language="nb" />);

    expect(
      screen.getByRole("link", { name: text.representasjonLenkeTekst["nb"] }),
    ).toBeInTheDocument();
  });

  it("should post only the ident when a representert is selected", () => {
    swrData[getFullmaktForhold] = { ...fullmakter, representerte: [begge] };

    render(<SelectFullmakt language="nb" />);

    const option = screen.getByRole<HTMLOptionElement>("option", {
      name: "Liv Larsen (fullmakt og vergemål)",
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: option.value },
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(postUserUrl);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      ident: "44444444444",
    });
  });

  it("should post only the ident when the user selects themself", () => {
    swrData[getFullmaktForhold] = fullmakter;

    render(<SelectFullmakt language="nb" />);

    const option = screen.getByRole<HTMLOptionElement>("option", {
      name: "Ola Nordmann (Deg)",
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: option.value },
    });

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      ident: "11111111111",
    });
  });

  it("should keep the representert selected when the person has both fullmakt and vergemål", () => {
    swrData[getFullmaktForhold] = {
      ...fullmakter,
      representerte: [...fullmakter.representerte, begge],
    };
    swrData[getFullmaktInfoUrl] = {
      viserRepresentertesData: true,
      forholdstype: "Fullmakt",
      forholdstyper: ["Fullmakt", "Verge"],
      representertNavn: "Liv Larsen",
      representertIdent: "44444444444",
    };

    render(<SelectFullmakt language="nb" />);

    expect(
      screen.getByRole<HTMLOptionElement>("option", {
        name: "Liv Larsen (fullmakt og vergemål)",
      }).selected,
    ).toBe(true);
  });

  it("should show nothing to choose when representerte is missing", () => {
    swrData[getFullmaktForhold] = {
      navn: "Ola Nordmann",
      ident: "11111111111",
    };

    render(<SelectFullmakt language="nb" />);

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("should use the repr endpoints", () => {
    expect(getFullmaktForhold).toMatch(/\/mine-saker-api\/repr\/forhold$/);
    expect(getFullmaktInfoUrl).toMatch(/\/mine-saker-api\/repr\/info$/);
    expect(postUserUrl).toMatch(/\/mine-saker-api\/repr\/representert$/);
  });
});

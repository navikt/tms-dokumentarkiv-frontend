import type { JournalpostProps } from "@components/journalpostliste/JournalpostInterfaces";
import type { Language } from "@language/language";
import { text } from "@language/text";
import { BodyShort, Heading, Select } from "@navikt/ds-react";
import {
  digisosUrl,
  getAlleJournalposterUrl,
  getFullmaktForhold,
  getFullmaktInfoUrl,
  hasDigisosContentUrl,
  pdlFullmaktUrl,
} from "@src/urls.client";
import {
  setIsError,
  setIsValgtRepresentant,
  setIsValidatingJournalposter,
} from "@store/store";
import { logCustomEvent, logNavigere } from "@utils/client/analytics";
import { fetcher, postUser } from "@utils/client/api";
import { type ChangeEvent, useEffect } from "react";
import useSWR from "swr";
import useSWRImmutable from "swr/immutable";
import styles from "./SelectFullmakt.module.css";

type Representasjonstype = "Fullmakt" | "Verge";

type Representert = {
  navn: string;
  ident: string;
  typer: Array<Representasjonstype>;
};

export interface Fullmakter {
  navn: string;
  ident: string;
  representerte: Array<Representert>;
}

export interface FullmaktInfoProps {
  viserRepresentertesData: boolean;
  forholdstype: Representasjonstype | null;
  forholdstyper: Array<Representasjonstype> | null;
  representertNavn: string;
  representertIdent: string;
}

const SelectFullmakt = ({ language }: { language: Language }) => {
  const {
    data: fullmakter,
    isLoading: isLoadingFullmakter,
    error: fullmaktsForholdError,
  } = useSWRImmutable<Fullmakter>(getFullmaktForhold, fetcher, {
    revalidateOnFocus: false,
  });

  const {
    data: fullmaktInfo,
    mutate: mutateUser,
    error: fullmaktsInfoError,
  } = useSWR<FullmaktInfoProps>(getFullmaktInfoUrl, fetcher, {
    revalidateOnFocus: false,
  });

  const { data: hasDigisosContent, error: hasDigisosContentError } =
    useSWR<boolean>(hasDigisosContentUrl, fetcher, {
      revalidateOnFocus: false,
    });

  const {
    mutate: mutateJournalposter,
    isValidating,
    error: mutateJournalposterError,
  } = useSWR<JournalpostProps[]>(getAlleJournalposterUrl, fetcher, {
    revalidateOnFocus: false,
  });

  useEffect(() => {
    setIsValidatingJournalposter(isValidating);
  }, [isValidating]);

  useEffect(() => {
    fullmaktInfo &&
      setIsValgtRepresentant(fullmaktInfo.viserRepresentertesData);
  }, [fullmaktInfo]);

  const handleSelectChange = async (event: ChangeEvent<HTMLSelectElement>) => {
    await postUser({ ident: event.target.value });
    mutateJournalposter();
    mutateUser();
  };

  if (isLoadingFullmakter) {
    return null;
  }

  if (fullmaktsForholdError || fullmaktsInfoError || mutateJournalposterError) {
    setIsError(true);
    return null;
  }

  const representerte = fullmakter?.representerte ?? [];
  const hasRepresenterte = representerte.length > 0;
  const hasFullmakter = representerte.some((representert) =>
    representert.typer.includes("Fullmakt"),
  );

  if (!hasRepresenterte) {
    return (
      <BodyShort size="medium" className={styles.heading} aria-live="polite">
        {text.representasjonStandardTekst[language] + fullmakter?.navn + ". "}
        {hasDigisosContent && (
          <span>
            <a
              href={digisosUrl}
              onClick={() =>
                logNavigere({
                  komponent: "Lenke",
                  kategori: "Sosialhjelp ingress",
                  lenketekst: text.sosialhjelpLenketekst["nb"],
                  destinasjon: digisosUrl,
                })
              }
            >
              {text.sosialhjelpLenketekst[language]}
            </a>
          </span>
        )}
      </BodyShort>
    );
  }

  const genererListe = () => {
    const originalUser = {
      navn: fullmakter?.navn + text.representasjonDeg[language],
      ident: fullmakter?.ident,
    };
    let nedtrekksliste = [originalUser];

    representerte.forEach((representert) => {
      const harFullmakt = representert.typer.includes("Fullmakt");
      const harVerge = representert.typer.includes("Verge");
      const forhold =
        harFullmakt && harVerge
          ? text.representasjonFullmaktOgVergemal[language]
          : harVerge
            ? text.representasjonVergemal[language]
            : text.representasjonFullmakt[language];
      const user = {
        navn: representert.navn + forhold,
        ident: representert.ident,
      };
      nedtrekksliste = [...nedtrekksliste, user];
    });

    return nedtrekksliste;
  };

  const nedtrekksliste = genererListe();

  return (
    <>
      {hasRepresenterte ? (
        <div className={styles.container}>
          <Select
            className={styles.select}
            label={text.representasjonLabel[language]}
            value={
              fullmaktInfo?.representertIdent ?? ""
            }
            onChange={handleSelectChange}
            onClick={() =>
              logCustomEvent("nedtrekksliste åpnet", {
                komponentId: "Nedtrekksliste",
                kontekst: "Representasjon",
              })
            }
            aria-controls="journalpostliste"
          >
            {fullmakter &&
              nedtrekksliste?.map((user) => (
                <option key={user.ident} value={user.ident}>
                  {user.navn}
                </option>
              ))}
          </Select>
          {hasFullmakter && (
            <a
              href={pdlFullmaktUrl}
              className={styles.lenke}
              onClick={() =>
                logNavigere({
                  komponent: "Lenke",
                  kategori: "Digital fullmakt innsynslenke",
                  lenketekst: text.representasjonLenkeTekst["nb"],
                  destinasjon: pdlFullmaktUrl,
                })
              }
            >
              {text.representasjonLenkeTekst[language]}
            </a>
          )}
        </div>
      ) : null}
      {fullmaktInfo?.viserRepresentertesData && (
        <Heading
          className={styles.representasjonsHeading}
          level="2"
          size="xsmall"
          aria-live="polite"
        >
          {text.representasjonStandardTekst[language] +
            fullmaktInfo?.representertNavn +
            ". "}
          {hasDigisosContent && (
            <span>
              <a
                href={digisosUrl}
                onClick={() =>
                  logNavigere({
                    komponent: "Lenke",
                    kategori: "Sosialhjelp ingress",
                    lenketekst: text.sosialhjelpLenketekst["nb"],
                    destinasjon: digisosUrl,
                  })
                }
              >
                {text.sosialhjelpLenketekst[language]}
              </a>
            </span>
          )}
        </Heading>
      )}
    </>
  );
};

export default SelectFullmakt;

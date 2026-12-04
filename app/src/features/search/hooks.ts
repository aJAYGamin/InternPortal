import { useEffect, useState } from "react";
import { titlesApi } from "../../lib/titlesApi";
import type { DirectoryPerson } from "../titles/types";

/**
 * People for the search. Loaded when the top bar mounts, and again each time the
 * search box gets focus (`load`) so new accounts show up. `loaded` is false until the
 * first answer, so the search can say "Searching…" rather than "No matches".
 */
export function usePeopleDirectory() {
  const [people, setPeople] = useState<DirectoryPerson[] | null>(null);

  function load() {
    titlesApi.listPeople().then(({ data }) => setPeople(data));
  }

  useEffect(() => {
    let active = true;
    titlesApi.listPeople().then(({ data }) => active && setPeople(data));
    return () => {
      active = false;
    };
  }, []);

  return { people: people ?? [], loaded: people !== null, load };
}

const API_URL = 'https://graphql.anilist.co';

export interface Anime {
  id: number;
  title: string;
  coverImage: string | null;
  year: number | null;
}

interface AniListMedia {
  id: number;
  title: {
    romaji: string | null;
    english: string | null;
    native: string | null;
  };
  coverImage: {
    large: string | null;
  } | null;
  seasonYear: number | null;
}

interface AniListResponse {
  data?: {
    Page?: {
      media: AniListMedia[];
    };
  };
  errors?: {
    message: string;
  }[];
}

const MEDIA_FIELDS = `
  id
  title {
    romaji
    english
    native
  }
  coverImage {
    large
  }
  seasonYear
`;

const SEARCH_QUERY = `
  query ($search: String!) {
    Page(page: 1, perPage: 15) {
      media(
        search: $search
        type: ANIME
        isAdult: false
        sort: SEARCH_MATCH
      ) {
        ${MEDIA_FIELDS}
      }
    }
  }
`;

const POPULAR_QUERY = `
  query {
    Page(page: 1, perPage: 12) {
      media(
        type: ANIME
        isAdult: false
        sort: POPULARITY_DESC
      ) {
        ${MEDIA_FIELDS}
      }
    }
  }
`;

let blockedUntil = 0;

export async function searchAnimes(
  search: string,
  signal?: AbortSignal
): Promise<Anime[]> {
  const normalizedSearch = search.trim();

  if (Date.now() < blockedUntil) {
    throw new Error(
      'Aguarde alguns instantes antes de pesquisar novamente.'
    );
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    signal,
    body: JSON.stringify({
      query: normalizedSearch
        ? SEARCH_QUERY
        : POPULAR_QUERY,
      variables: normalizedSearch
        ? { search: normalizedSearch }
        : {},
    }),
  });

  if (response.status === 429) {
    const retryAfter = Number(
      response.headers.get('Retry-After')
    );

    blockedUntil =
      Date.now() +
      (
        Number.isFinite(retryAfter) &&
        retryAfter > 0
          ? retryAfter
          : 60
      ) * 1000;

    throw new Error(
      'Limite de pesquisas atingido. Tente novamente mais tarde.'
    );
  }

  if (!response.ok) {
    throw new Error(
      'Não foi possível consultar o catálogo de animes.'
    );
  }

  const result: AniListResponse =
    await response.json();

  if (result.errors?.length) {
    throw new Error(
      'O catálogo está temporariamente indisponível.'
    );
  }

  return (
    result.data?.Page?.media ?? []
  ).map((anime) => ({
    id: anime.id,
    title:
      anime.title.english ||
      anime.title.romaji ||
      anime.title.native ||
      'Título desconhecido',
    coverImage:
      anime.coverImage?.large ?? null,
    year: anime.seasonYear,
  }));
}

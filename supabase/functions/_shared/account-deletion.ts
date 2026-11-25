export type StorageDeletionClient = {
  storage: {
    from: (bucket: string) => {
      list: (
        path: string,
        options: {
          limit: number;
          offset: number;
          sortBy: { column: "name"; order: "asc" | "desc" };
        },
      ) => Promise<{ data: Array<{ name: string; id?: string | null }> | null; error: unknown | null }>;
      remove: (paths: string[]) => Promise<{ data?: unknown; error: unknown | null }>;
    };
  };
};

export type StorageDeletionResult = {
  removedPaths: string[];
  error: string | null;
};

async function listOwnedPaths(
  storageClient: StorageDeletionClient,
  bucket: string,
  prefix: string,
) {
  const paths: string[] = [];
  const limit = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await storageClient.storage
      .from(bucket)
      .list(prefix, {
        limit,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
    if (error) throw new Error(`Storage enumeration failed for ${bucket}.`);
    if (!data) throw new Error(`Storage enumeration returned no result for ${bucket}.`);

    for (const item of data) {
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id) {
        paths.push(fullPath);
      } else {
        const nested = await listOwnedPaths(storageClient, bucket, fullPath);
        paths.push(...nested);
      }
    }

    if (data.length < limit) break;
    offset += limit;
  }

  return paths;
}

export async function deleteOwnedStorageObjects(
  storageClient: StorageDeletionClient,
  userId: string,
): Promise<StorageDeletionResult> {
  const buckets = ["assignment-submissions", "live-voice-notes"];
  const removedPaths: string[] = [];

  for (const bucket of buckets) {
    let ownedPaths: string[];
    try {
      ownedPaths = await listOwnedPaths(storageClient, bucket, userId);
    } catch {
      return {
        removedPaths,
        error: `Owned storage could not be enumerated in ${bucket}.`,
      };
    }

    if (!ownedPaths.length) continue;
    for (let index = 0; index < ownedPaths.length; index += 500) {
      const batch = ownedPaths.slice(index, index + 500);
      const { error } = await storageClient.storage.from(bucket).remove(batch);
      if (error) {
        return {
          removedPaths,
          error: `Owned storage could not be removed from ${bucket}.`,
        };
      }
      removedPaths.push(...batch);
    }

    let remainingPaths: string[];
    try {
      remainingPaths = await listOwnedPaths(storageClient, bucket, userId);
    } catch {
      return {
        removedPaths,
        error: `Owned storage removal could not be verified in ${bucket}.`,
      };
    }
    if (remainingPaths.length) {
      return {
        removedPaths,
        error: `Some owned objects remain in ${bucket}.`,
      };
    }
  }

  return { removedPaths, error: null };
}

import {lstat, rm} from 'node:fs/promises';

export async function closeProfile(context, profile) {
  try {
    await context?.close();
  } finally {
    if (profile) {
      await rm(profile, {recursive:true, force:true});
      let remains = false;
      try { await lstat(profile); remains = true; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      if (remains) throw new Error(`Temporary browser profile remains: ${profile}`);
    }
  }
}

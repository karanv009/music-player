// Browser has no access to the phone's local MediaStore files.
export async function localArtwork(_uri: string, _version: number | string = 0): Promise<{ uri: string } | undefined> {
  return undefined;
}

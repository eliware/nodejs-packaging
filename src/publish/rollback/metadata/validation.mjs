export default function validateGenerationMetadata(active, manifest, generation) {
  if (
    active.metadata_version !== "0.1.0" ||
    active.schema !== 1 ||
    active.generation !== generation
  )
    throw new Error("generation metadata does not match its directory");
  if (
    manifest.metadata_version !== "0.1.0" ||
    manifest.schema !== 1 ||
    manifest.generation_id !== generation ||
    manifest.signed !== true ||
    manifest.publication_ready !== true ||
    !Array.isArray(manifest.files)
  )
    throw new Error("generation manifest is not publication ready");
}

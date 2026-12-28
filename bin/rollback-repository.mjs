#!/usr/bin/env node
import rollbackRepository from "../src/publish/rollback/entrypoint.mjs";

await rollbackRepository();

// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { parentPort, workerData } from "node:worker_threads";
import { renderPdf } from "./pdf.js";

// Started by pdfJobs.js for one PDF at a time
parentPort.postMessage(await renderPdf(workerData.document, workerData.title));

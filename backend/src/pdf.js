// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { pdfDefinition } from "@resuvue/shared/pdf";
import pdfmake from "pdfmake";
import roboto from "pdfmake/fonts/Roboto.js";

pdfmake.setFonts(roboto);
// Résumé content must never make the server open a file or a web address
const fontFiles = Object.values(roboto.Roboto);
pdfmake.setLocalAccessPolicy(file => fontFiles.includes(file));
pdfmake.setUrlAccessPolicy(() => false);

export const renderPdf = (document, title) => pdfmake.createPdf(pdfDefinition(document, title)).getBuffer();

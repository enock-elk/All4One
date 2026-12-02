import React, { useState, useEffect, useMemo, useRef, memo } from 'react';
import { 
  Mail, 
  Send, 
  Copy, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  Plus,
  Minus,
  RotateCcw,
  GripVertical,
  Info,
  Eye,
  ChevronDown,
  X,
} from 'lucide-react';
import { AC_LOGO_DATA_URI } from './ac-logo-b64.js';
import { getWorkspaceName } from '../workspace-identity.js';
import {
  createGmailDraft,
  isGmailConnected,
  requestGmailAccessToken,
  restoreGmailSession,
  clearGmailToken,
  describeGmailConnectError,
  markEmailSessionVisited,
  shouldOfferGmailConnect,
  hasPriorGmailGrant,
  gmailSessionNeedsRenewSoon,
  hasLastingGmailAccess,
  prepareGmailConnect,
} from '../gmail-draft.js';
import { showAppToast } from '../ui-prefs.js';
const GAS_API_URL = "https://script.google.com/macros/s/AKfycbw-M9kVkSSXKuJ49tohaconx99-l5VcbU1xSNeUTccX2gs0prok3LltyTyO7mdNKtm8/exec";

const INPUT_CLASS = "w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm outline-none focus:border-amber-500 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark] transition-all";
const INPUT_PAGE_CLASS = "w-full p-3 rounded-xl border border-amber-300/80 dark:border-amber-500/50 bg-amber-50/70 dark:bg-amber-950/30 text-sm outline-none focus:border-amber-500 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark] transition-all";
const INPUT_BLOCKING_CLASS = "w-full p-3 rounded-xl border border-rose-300/80 dark:border-rose-400/50 bg-rose-50/50 dark:bg-rose-950/20 text-sm outline-none focus:border-rose-400 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark] transition-all";
const CHROME_CLASS = "flex items-stretch rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden focus-within:border-amber-500 dark:[color-scheme:dark] transition-all";
const CHROME_BLOCKING_CLASS = "flex items-stretch rounded-xl border border-rose-300/80 dark:border-rose-400/50 bg-rose-50/50 dark:bg-rose-950/20 overflow-hidden focus-within:border-rose-400 dark:[color-scheme:dark] transition-all";
const CHROME_INNER = "border-0 bg-transparent text-sm outline-none text-slate-900 dark:text-slate-100";
const NATIVE_OPTION_CLASS = "bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100";

// Brand colours from official Actuary Consulting signature
const SIG = {
  tan: '#B3936E',
  nameShadow: '#E9BF81',
  logoTan: '#B6946A',
  logoGrey: '#8D8D8D',
  label: '#7F7F7F',
  text: '#7F7F7F',
  link: '#1155cc',
  disclaimer: '#D0CECE',
  disclaimerShadow: '#EEDDD1',
};

// Logo native 930×268 — width tracks address line via table layout below

// Signature HTML with embedded transparent logo image
const getSignatureHtml = () => `
<br>
<br>
<div style="font-family: Verdana, Geneva, sans-serif; line-height: 1.35; color: ${SIG.tan};">
  <p style="margin: 0; font-size: 10pt; font-weight: bold; color: ${SIG.tan}; text-shadow: 0.25px 0.25px 0 ${SIG.nameShadow};">Namir Waisberg</p>
  <p style="margin: 0; font-size: 10pt; font-weight: normal; color: ${SIG.tan};">Managing Director</p>
  <p style="margin: 0; font-size: 9pt; font-weight: normal; color: ${SIG.tan};">BEconSc (Cum Laude) BSc Hons (Cum Laude) (Wits) Actuary CFA</p>
</div>
<div style="font-family: Verdana, Geneva, sans-serif; font-size: 9pt; line-height: 1.55; margin-top: 10px;">
  <p style="margin: 0; color: ${SIG.text};">
    <strong style="color: ${SIG.label};">T</strong>&nbsp;011 463 0313&nbsp;&nbsp;&nbsp;
    <strong style="color: ${SIG.label};">M</strong>&nbsp;082 374 5552
  </p>
  <p style="margin: 0; color: ${SIG.text};">
    <strong style="color: ${SIG.label};">E</strong>&nbsp;<a href="mailto:namir@actuaryconsulting.co.za" style="color: ${SIG.link}; text-decoration: underline;">namir@actuaryconsulting.co.za</a>&nbsp;
    <strong style="color: ${SIG.label};">W</strong>&nbsp;<a href="https://actuaryconsulting.co.za" target="_blank" rel="noopener noreferrer" style="color: ${SIG.link}; text-decoration: underline;">actuaryconsulting.co.za</a>
  </p>
</div>
<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="margin-top: 2px;">
  <tr>
    <td style="font-family: Verdana, Geneva, sans-serif; font-size: 9pt; line-height: 1.55; color: ${SIG.text}; white-space: nowrap;">
      <strong style="color: ${SIG.label};">A</strong>&nbsp;Corner 5<sup style="font-size: 0.75em; vertical-align: super;">th</sup> &amp; Maude Street, Sandown, Sandton, 2031
    </td>
  </tr>
  <tr>
    <td style="padding-top: 10px; line-height: 0; font-size: 0;">
      <img src="${AC_LOGO_DATA_URI}" alt="Actuary Consulting" width="302" style="display: block; width: 302px; max-width: 100%; height: auto; border: 0;" />
    </td>
  </tr>
</table>
<p style="margin: 0; font-family: Verdana, Geneva, sans-serif; font-size: 7.5pt; color: ${SIG.disclaimer}; text-shadow: 0.25px 0.25px 0 ${SIG.disclaimerShadow}; text-align: justify; line-height: 1.65;">
  The information contained in this email is confidential and may be subject to legal privilege. The content of this email, which may include one or more attachments, is strictly confidential, and is intended solely for the use of the named recipient/s. If you are not the intended recipient, you cannot use, copy, distribute, disclose or retain the email or any part of its contents or take any action in reliance on it. If you have received this email in error, please email the sender by replying to this message and to permanently delete it and all attachments from your computer. All reasonable precautions have been taken to ensure that no viruses are present in this email and the company cannot accept responsibility for any loss or damage arising from the use of this email or attachments.
</p>
`;

const KUBHEKA_APN_HTML = 'In accordance with the precedent set by the court in <em>Kubheka v RAF</em> (5 November 2025) and the Advisory Practice Note issued by the Actuarial Society of South Africa (APN 702), we are required to obtain all available supporting documentation related to earnings referenced in the Industrial Psychologist report. Compliance with these requirements is important to ensure adherence to professional standards.';
const TURNAROUND = 'We will provide the report within 24 hours once the abovementioned information is provided and no further information is required.';
const DEPENDENCY_NOTE = 'Kindly note that the calculation is dependent on the information we have requested since it will directly increase the claim.';
const SIGN_OFF = 'Kind regards<br/>Namir';
const GENDER_OPTIONS = [
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
];

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function filled(value, placeholder) {
  const trimmed = String(value ?? '').trim();
  return trimmed || placeholder;
}

function htmlField(vars, key, placeholder) {
  return escapeHtml(filled(vars[key], placeholder));
}

function formatClaimantShortName(fullName, gender) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  const title = gender === 'Female' ? 'Ms' : gender === 'Male' ? 'Mr' : '';
  let core;
  if (parts.length === 1) {
    core = parts[0];
  } else {
    const surname = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map((part) => part.charAt(0).toUpperCase()).join('');
    core = `${initials} ${surname}`;
  }
  return title ? `${title} ${core}` : core;
}

function possessivePronoun(gender) {
  if (gender === 'Female') return 'her';
  if (gender === 'Male') return 'his';
  return '[his/her]';
}

function claimantShortLabel(vars) {
  return formatClaimantShortName(vars.claimantFullName, vars.gender) || '[Claimant]';
}

function claimantFullLabel(vars) {
  return filled(vars.claimantFullName, '[Claimant]');
}

function draftSubject(draftName, claimantLabel) {
  return `${draftName} \u2014 ${claimantLabel}`;
}

function gmailBulletList(items) {
  const rows = (Array.isArray(items) ? items : []).filter((item) => String(item || '').trim()).map((item) => (
    `<li dir="ltr" style="margin-left:15px"><div>${item}</div></li>`
  )).join('');
  if (!rows) return '';
  return `<ul style="margin-top:0;margin-bottom:0">${rows}</ul>`;
}

function htmlList(items, emptyPlaceholder) {
  const cleaned = (Array.isArray(items) ? items : []).map((item) => String(item || '').trim()).filter(Boolean);
  const source = cleaned.length ? cleaned : [emptyPlaceholder];
  return gmailBulletList(source.map((item) => escapeHtml(item)));
}

function inTheLine(value, source, valuePlaceholder, sourcePlaceholder) {
  return `${filled(value, valuePlaceholder)} in the ${filled(source, sourcePlaceholder)}.`;
}

function thankYouLoe(claimantHtml) {
  return `Thank you for requesting a Loss of Earnings calculation for <strong>${claimantHtml}</strong>.`;
}

/** One illegible ID stays a sentence. Several become a list of “Name’s ID document.” */
function clearerIdRequest(names, hasPriorRequest) {
  const lead = requestLead(hasPriorRequest);
  const cleaned = (Array.isArray(names) ? names : []).map((item) => String(item || '').trim()).filter(Boolean);
  if (cleaned.length <= 1) {
    const name = escapeHtml(cleaned[0] || '[Name]');
    return `${lead} provide a clearer copy of ${name}\u2019s ID document as the current one is illegible.`;
  }
  const items = cleaned.map((name) => `${name}\u2019s ID document.`);
  return `${lead} provide clearer copies of the following ID documents as the current ones are illegible:${htmlList(items, '')}`;
}

function instructionLetterRequest(docs, hasPriorRequest) {
  return `${requestLead(hasPriorRequest)} assist us by providing the following documents mentioned in the Instruction letter:${htmlList(docs, '[Document mentioned in the Instruction letter]')}`;
}

function orIdDocumentLine(gender) {
  return `or alternatively, kindly provide a copy of ${possessivePronoun(gender)} ID document.`;
}

function orIdDocumentPronoun(pronoun) {
  return `or alternatively, kindly provide a copy of ${pronoun} ID document.`;
}

function withPeriod(text) {
  const value = String(text || '').trim();
  if (!value) return value;
  return /[.!?]$/.test(value) ? value : `${value}.`;
}

function htmlRichList(items) {
  return gmailBulletList((Array.isArray(items) ? items : []).filter(Boolean));
}

function sameDocument(left, right) {
  const a = String(left || '').trim().toLowerCase();
  const b = String(right || '').trim().toLowerCase();
  return Boolean(a && b && a === b);
}

function boldReportLine(value, source, valuePlaceholder, sourcePlaceholder, page) {
  const pageText = String(page || '').trim();
  const pageHtml = pageText ? ` (Page ${escapeHtml(pageText)})` : '';
  return `<strong>${escapeHtml(filled(value, valuePlaceholder))}</strong> in the ${escapeHtml(filled(source, sourcePlaceholder))}${pageHtml}.`;
}

const SURNAME_PARTICLES = new Set([
  'van', 'von', 'de', 'del', 'der', 'den', 'da', 'di', 'la', 'le', 'du', 'dos', 'das',
  'ter', 'ten', 'op', 'af', 'zu', 'zur', 'bin', 'al', 'el', 'st', 'sint',
]);

function tokenLooksLikeInitials(token) {
  const clean = String(token || '').replace(/\./g, '').trim();
  return /^[A-Za-z]{1,4}$/.test(clean) && clean === clean.toUpperCase();
}

/** "Tanaka Christopher Mokgoro" → "TC Mokgoro"; "Tanaka van Niekerk" → "T van Niekerk"; "TC Mokgoro" stays. */
function formatClaimantDisplayName(rawName) {
  const parts = String(rawName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts.join(' ');
  if (tokenLooksLikeInitials(parts[0])) return parts.join(' ');

  const given = [];
  let index = 0;
  while (index < parts.length - 1) {
    const next = parts[index + 1].toLowerCase().replace(/\./g, '');
    if (SURNAME_PARTICLES.has(next)) {
      given.push(parts[index]);
      index += 1;
      break;
    }
    if (index === parts.length - 2) {
      given.push(parts[index]);
      index += 1;
      break;
    }
    given.push(parts[index]);
    index += 1;
  }
  const surname = parts.slice(index).join(' ');
  if (!given.length || !surname) return parts.join(' ');
  const initials = given.map((part) => part.charAt(0).toUpperCase()).join('');
  return `${initials} ${surname}`;
}

function masterClaimantHtml(vars) {
  const title = filled(vars.claimantTitle, 'Mr/Ms');
  const name = formatClaimantDisplayName(filled(vars.claimantName, '[Claimant]'));
  return `<strong>${escapeHtml(title)} ${escapeHtml(name)}</strong>`;
}

function masterClaimantLabel(vars) {
  return `${filled(vars.claimantTitle, 'Mr/Ms')} ${formatClaimantDisplayName(filled(vars.claimantName, '[Claimant]'))}`;
}

function masterPronoun(vars) {
  const title = String(vars.claimantTitle || '').trim().toLowerCase();
  if (title === 'ms' || title === 'mrs' || title === 'miss') return 'her';
  if (title === 'mr') return 'his';
  return 'his/her';
}

function kubhekaParagraph(hasPriorRequest) {
  if (!hasPriorRequest) return KUBHEKA_APN_HTML;
  return `Also, ${KUBHEKA_APN_HTML.charAt(0).toLowerCase()}${KUBHEKA_APN_HTML.slice(1)}`;
}

function requestLead(hasPriorRequest) {
  return hasPriorRequest ? 'Also, kindly' : 'Kindly';
}

const REPORT_SOURCES = [
  'OT report',
  'IP report',
  'Addendum IP Report',
  'Joint IP Report',
  'Instruction Email',
  'Instruction Letter',
  'RAF Report',
  'RAF Form',
  'Ortho Report',
  'Hospital records',
  'Medico-legal report',
];

const LOS_SOURCES = [
  ...REPORT_SOURCES,
  'Post-mortem report',
  'Inquest report',
  'Proof of dependency',
  'Letter of authority',
  'SAPS accident report',
];

function reportSourceField(key, label, defaultValue, extra = {}) {
  return {
    key,
    label,
    type: 'source',
    default: defaultValue,
    options: REPORT_SOURCES,
    ...extra,
  };
}

const INFORMAL_REQUEST_DEFAULT = 'Also, please provide the proof of earnings for the (Insert Informal self employed business and time period) :';
const DEFAULT_EARNINGS_ORDER = ['formal', 'informal'];
const FORMAL_EARNINGS_KEYS = new Set(['secFormal', 'secFormalDocs', 'formalDocs', 'formalEarnings']);
const INFORMAL_EARNINGS_KEYS = new Set(['secInformal', 'secInformalDocs', 'informalDocs', 'informalRequest']);

function normalizeEarningsOrder(order) {
  const seen = [];
  for (const item of Array.isArray(order) ? order : []) {
    if (DEFAULT_EARNINGS_ORDER.includes(item) && !seen.includes(item)) seen.push(item);
  }
  for (const item of DEFAULT_EARNINGS_ORDER) {
    if (!seen.includes(item)) seen.push(item);
  }
  return seen;
}

function orderEarningsFields(fields, earningsOrder) {
  const groups = { formal: [], informal: [] };
  const before = [];
  const after = [];
  let seenEarnings = false;
  for (const field of fields) {
    if (FORMAL_EARNINGS_KEYS.has(field.key)) {
      groups.formal.push(field);
      seenEarnings = true;
      continue;
    }
    if (INFORMAL_EARNINGS_KEYS.has(field.key)) {
      groups.informal.push(field);
      seenEarnings = true;
      continue;
    }
    if (!seenEarnings) before.push(field);
    else after.push(field);
  }
  if (!seenEarnings) return fields;
  return [
    ...before,
    ...normalizeEarningsOrder(earningsOrder).flatMap((id) => groups[id]),
    ...after,
  ];
}

function isBlockStart(field) {
  if (!field || field.showWhen || field.nested || field.embedded) return false;
  return field.type === 'toggle' || field.type === 'dependants';
}

function templateBlocks(fields) {
  const fixed = [];
  const blocks = [];
  let current = null;
  (fields || []).forEach((field) => {
    if (isBlockStart(field)) {
      current = { id: field.key, fields: [field] };
      blocks.push(current);
      return;
    }
    if (current && (field.nested || field.showWhen || field.embedded)) {
      current.fields.push(field);
      return;
    }
    current = null;
    fixed.push(field);
  });
  return { fixed, blocks };
}

const OPENING_GROUP_KEYS = new Set(['audience', 'draftStage', 'caseType', 'attorneyFirm']);

function templateBlockKeys(template) {
  return templateBlocks(template?.fields).blocks.map((block) => block.id);
}

function normalizeBlockOrder(order, keys) {
  const known = new Set(keys);
  const next = [];
  (Array.isArray(order) ? order : []).forEach((key) => {
    if (known.has(key) && !next.includes(key)) next.push(key);
  });
  keys.forEach((key) => {
    if (!next.includes(key)) next.push(key);
  });
  return next;
}

function blockIsTicked(key, variables) {
  return variables?.[key] === true;
}

const ID_CONFIRM_BLOCKS = new Set(['secDob', 'secName', 'secNameOrder', 'secSurname', 'secGender']);

function idConfirmRunMap(order, variables) {
  const active = (Array.isArray(order) ? order : []).filter((key) => variables?.[key] === true);
  const info = new Map();
  let run = [];
  const flush = () => {
    run.forEach((key, index) => {
      info.set(key, { size: run.length, last: index === run.length - 1 });
    });
    run = [];
  };
  active.forEach((key) => {
    if (ID_CONFIRM_BLOCKS.has(key)) run.push(key);
    else flush();
  });
  flush();
  return info;
}

function promoteTickedBlock(order, keys, variables, key) {
  const normalized = normalizeBlockOrder(order, keys);
  const selected = normalized.filter((id) => id !== key && blockIsTicked(id, variables));
  const rest = normalized.filter((id) => id !== key && !blockIsTicked(id, variables));
  if (ID_CONFIRM_BLOCKS.has(key)) {
    let insertAt = -1;
    selected.forEach((id, index) => {
      if (ID_CONFIRM_BLOCKS.has(id)) insertAt = index + 1;
    });
    if (insertAt >= 0) {
      const nextSelected = [...selected];
      nextSelected.splice(insertAt, 0, key);
      return [...nextSelected, ...rest];
    }
  }
  return [...selected, key, ...rest];
}

function releaseTickedBlock(order, keys, variables, key) {
  const normalized = normalizeBlockOrder(order, keys);
  const selected = normalized.filter((id) => id !== key && blockIsTicked(id, variables));
  const parked = keys.filter((id) => !selected.includes(id));
  return [...selected, ...parked];
}

function moveBlockBefore(order, keys, fromId, toId, placeAfter = false) {
  const list = normalizeBlockOrder(order, keys);
  const from = list.indexOf(fromId);
  if (from < 0 || !list.includes(toId) || fromId === toId) return list;
  const next = list.filter((id) => id !== fromId);
  let index = next.indexOf(toId);
  if (index < 0) return list;
  if (placeAfter) index += 1;
  next.splice(index, 0, fromId);
  return next;
}

const CASE_TYPE_CUSTOM = '__custom__';
const CASE_TYPE_OPTIONS = ['RAF', 'General Damages', 'Wrongful Arrest', 'Personal Injury'];

function resolvedCaseType(vars) {
  if (vars?.caseType === CASE_TYPE_CUSTOM) return String(vars.caseTypeCustom || '').trim();
  return String(vars?.caseType || 'RAF').trim();
}

function rafMatter(vars) {
  const type = resolvedCaseType(vars);
  return !type || type.toLowerCase() === 'raf';
}

function blocksLaneRect() {
  const column = document.querySelector('#email-root [data-block-column]');
  if (!column) return null;
  const col = column.getBoundingClientRect();
  const scroller = column.closest('.overflow-y-auto');
  const view = scroller ? scroller.getBoundingClientRect() : col;
  const top = Math.max(col.top, view.top);
  const bottom = Math.min(col.bottom, view.bottom);
  if (bottom - top < 24 || col.width < 40) return null;
  return { left: col.left, right: col.right, top, bottom, width: col.width };
}

function pointerInLane(x, y, lane) {
  if (!lane) return false;
  return x >= lane.left - 8 && x <= lane.right + 8 && y >= lane.top - 8 && y <= lane.bottom + 8;
}

function legacyBlockHandlers(vars, claimantHtml, hasPrior, push) {
  return {
    secOutstanding() {
      if (!vars.secOutstanding) return;
      push('outstanding', `${requestLead(hasPrior())} assist us by confirming the following outstanding information:${htmlList(vars.outstandingItems, '[Outstanding information]')}`);
    },
    secGender() {
      if (!vars.secGender) return;
      push('gender', `${requestLead(hasPrior())} confirm whether ${claimantHtml} is a male or female.`);
    },
    secMissingDate() {
      if (!vars.secMissingDate) return;
      const word = rafMatter(vars) ? 'accident' : 'incident';
      const sentence = `The date of ${word} was not provided. Kindly assist by providing the date of ${word}.`;
      push('missing-date', hasPrior() ? `Also, ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}` : sentence);
    },
    secLink() {
      if (!vars.secLink) return;
      const lead = hasPrior()
        ? 'Also, kindly note we are unable to view the link. Please kindly share access openly.'
        : 'Please kindly note we are unable to view the link. Please kindly share access openly.';
      push('link', `${lead}<br/><br/>Apologies for any inconvience.`);
    },
  };
}

const SHARED_REQUEST_BLOCKS = [
  {
    key: 'secOutstanding',
    label: 'Outstanding information',
    type: 'toggle',
    guidance: 'Lists the outstanding items. This replaces the missing-information draft.',
  },
  {
    key: 'outstandingItems',
    label: 'Outstanding items',
    type: 'lines',
    placeholder: 'Type an outstanding item…',
    showWhen: { key: 'secOutstanding', equals: true },
    nested: true,
  },
  {
    key: 'secGender',
    label: 'Confirm gender',
    type: 'toggle',
    guidance: 'Asks whether the claimant is male or female.',
  },
  {
    key: 'secMissingDate',
    label: 'Date not provided',
    type: 'toggle',
    guidance: 'Asks for the date of accident on a RAF matter, or the date of the incident for any other case type.',
  },
  {
    key: 'secLink',
    label: 'Link not opening',
    type: 'toggle',
    guidance: 'Says the link cannot be viewed and asks them to share access.',
  },
];

function blockDropAt(clientY, fromId) {
  const cards = [...document.querySelectorAll('#email-root [data-block-column] [data-block-id]')];
  if (!cards.length) return { over: fromId, after: false };
  for (const card of cards) {
    const rect = card.getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) {
      return { over: card.dataset.blockId, after: false };
    }
  }
  const last = cards[cards.length - 1];
  return { over: last.dataset.blockId, after: last.dataset.blockId !== fromId };
}

function groupFieldRows(fields) {
  return fields.reduce((rows, field) => {
    const previous = rows[rows.length - 1];
    if (field.row && previous?.[0]?.row === field.row) previous.push(field);
    else rows.push([field]);
    return rows;
  }, []);
}

const PREVIEW_SKIP_PARTS = new Set(['greeting', 'opening', 'turnaround', 'signoff']);

function previewBlockHtml(template, blockKey, liveVars) {
  if (typeof template?.compile !== 'function') return '';
  const vars = initialVariables(template);
  if (liveVars?.caseType) {
    vars.caseType = liveVars.caseType;
    vars.caseTypeCustom = liveVars.caseTypeCustom || '';
  }
  const header = (template.fields || []).find((field) => field.key === blockKey);
  if (header?.type === 'toggle') vars[blockKey] = true;
  if (blockKey === 'adults') {
    vars.adults = [{ title: 'Mr/Ms', name: '', outstandingId: true }];
  }
  if (blockKey === 'children') {
    vars.children = [{ name: '', outstandingBirth: true }];
  }
  vars.blockOrder = [blockKey, ...templateBlockKeys(template).filter((key) => key !== blockKey)];
  const compiled = template.compile(vars);
  return (compiled?.parts || [])
    .filter((part) => part && !PREVIEW_SKIP_PARTS.has(part.id) && String(part.html || '').trim())
    .map((part) => part.html)
    .join('<br/><br/>');
}

const INFORMAL_EARNINGS_PROOF = [
  'Previous clients.',
  'Previous suppliers.',
  'Previous employees.',
  'Previous co-workers.',
  'Competitors.',
  'Other independent persons with direct knowledge of the claimant\u2019s business activities.',
];

const FORMAL_EARNINGS_PROOF = [
  'Payslips',
  'Tax returns',
  'Annual Financial statements',
  'Bank statements',
  'An employer certificate',
  'An affidavit from the employer confirming the claimant\'s earnings.',
];

function fieldIsVisible(field, variables) {
  if (field.loeOnly && variables?.audience === 'incident') return false;
  if (field.showWhen && variables?.[field.showWhen.key] !== field.showWhen.equals) return false;
  if (field.sameSource) {
    const [left, right] = field.sameSource;
    if (!sameDocument(variables?.[left], variables?.[right])) return false;
  }
  return true;
}

function subjectHasContent(value) {
  return Boolean(String(value || '').replace(/^\(DRAFT\)\s*/i, '').trim());
}

function fieldHasValue(field, variables) {
  const value = variables?.[field.key];
  if (field.type === 'lines') {
    return (Array.isArray(value) ? value : []).some((line) => String(line || '').trim());
  }
  if (field.type === 'toggle') return true;
  return Boolean(String(value ?? '').trim());
}

/** Page slots are optional — soft-confirm on push instead of hard-blocking. */
function isPageNumberField(field) {
  return Boolean(field?.embedded) || /Page$/i.test(String(field?.key || ''));
}

function titleNeedsChoice(title) {
  const value = String(title || '').trim();
  return !value || value === 'Mr/Ms';
}

/** Confirm gender means the title is still unknown, so Mr/Ms is allowed. */
function claimantTitleCanWait(variables) {
  return Boolean(variables?.secGender);
}

function titlePronouns(title) {
  const value = String(title || '').trim().toLowerCase();
  if (value === 'ms' || value === 'mrs' || value === 'miss') return { subject: 'she', possessive: 'her' };
  if (value === 'mr') return { subject: 'he', possessive: 'his' };
  return { subject: 'he/she', possessive: 'his/her' };
}

const ADULT_REQUESTS = [
  { key: 'outstandingId', label: 'Outstanding ID' },
  { key: 'clearerId', label: 'Clearer ID' },
  { key: 'allQueries', label: 'All queries' },
  { key: 'residing', label: 'Residing only' },
  { key: 'claiming', label: 'Claiming only' },
];

const CHILD_REQUESTS = [
  { key: 'outstandingBirth', label: 'Birth certificate' },
  { key: 'clearerBirth', label: 'Clearer birth certificate' },
  { key: 'extendAge', label: 'Extend dependency age' },
];

function dependantRequests(role) {
  return role === 'child' ? CHILD_REQUESTS : ADULT_REQUESTS;
}

function blankDependant(role) {
  const person = { name: '', title: 'Mr/Ms' };
  dependantRequests(role).forEach((item) => { person[item.key] = false; });
  return person;
}

function dependantIncomplete(role, person) {
  if (!String(person?.name || '').trim()) return true;
  if (role !== 'child' && titleNeedsChoice(person?.title)) return true;
  return !dependantRequests(role).some((item) => person?.[item.key]);
}

function boldPerson(person, { titled = false } = {}) {
  const name = filled(person?.name, '[Name]');
  if (!titled) return `<strong>${escapeHtml(name)}</strong>`;
  const title = filled(person?.title, 'Mr/Ms');
  return `<strong>${escapeHtml(title)} ${escapeHtml(formatClaimantDisplayName(name))}</strong>`;
}

function alsoPrefix(hasPriorRequest, sentence) {
  if (!hasPriorRequest) return sentence;
  return `Also, ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
}

function losFormalEarnings(deceasedHtml, pronouns, hasPriorRequest) {
  const { subject, possessive } = pronouns;
  return [
    `${requestLead(hasPriorRequest)} note that, in accordance with our latest regulations, we require independent proof of earnings (not self-reported) before we are able to proceed with any calculation. We therefore request that you please provide proof of earnings for ${deceasedHtml}:`,
    'Employment at the time of the accident',
    `Acceptable documentation may include:${htmlList([
      'Payslips',
      'Bank statements',
      'An employer certificate',
      `An affidavit from the employer confirming ${possessive} earnings`,
    ], '')}`,
    `Should it not be possible to obtain proof of earnings from the former employer, we will require independent confirmation of ${possessive} job description. This may be obtained from a colleague, a competitor in the area where ${subject} worked, or another independent third party who is not related to the claimant.`,
    `Once we receive confirmation of ${possessive} job title and duties, we will be able to benchmark ${possessive} earnings accordingly. This approach ensures a more accurate and reliable assessment than relying on self-reported earnings.`,
  ].join('<br/><br/>');
}

function losInformalEarnings(hasPriorRequest) {
  const opening = hasPriorRequest
    ? 'Also, as part of our updated requirements for self-employed claimants'
    : 'As part of our updated requirements for self-employed claimants';
  return [
    `${opening}, we are now required to obtain independent verification that the business existed and that the stated earnings are reasonable when compared to those of similar businesses. This measure has been introduced in response to an increase in irregularities noted in reported earnings and will now form part of our standard assessment process.`,
    `Accordingly, we kindly request the following additional information in respect of the deceased self-employment:${htmlList([
      'At least three affidavits from independent individuals (for example, clients and not family members) confirming that the deceased performed work for them; and',
      'Affidavits from competitors operating in the same area confirming typical profit or income levels for similar work, to enable us to assess the reasonableness of the reported earnings.',
    ], '')}`,
  ].join('<br/><br/>');
}

function losAllQueries(nameHtml, pronouns, hasPriorRequest) {
  return [
    `${requestLead(hasPriorRequest)} assist us by confirming if ${nameHtml} is also claiming for Loss of Support.`,
    'If yes, please provide the following information:',
    htmlList([
      `What is ${pronouns.possessive} relation to the deceased?`,
      `Did ${pronouns.subject} reside with the deceased?`,
      `Did ${pronouns.subject} contribute to the household income? If yes, please provide proof of earnings in the form of payslips/bank statements/affidavits.`,
    ], ''),
  ].join('<br/><br/>');
}

function losExtendAge(nameHtml, hasPriorRequest) {
  return [
    `${requestLead(hasPriorRequest)} note the standard dependency ages are 18 and 21, as accepted by RAF. However, the dependency period can potentially be extended if evidence supports it.`,
    `To assess if the dependency age can be extended, we require documentation for ${nameHtml}, specifically:`,
    `a. Educational Extension:${htmlList([
      'School Records/Matric Certificate: To confirm the date of their final schooling.',
      'Tertiary Qualification/Enrollment Proof: Indicating that they were still studying past the age of 21.',
    ], '')}`,
    `b. Medical Extension:${htmlList([
      'Medical Records/Disability Proof: To confirm any medical condition or disability that would necessitate the dependency continuing beyond the assumed ages.',
    ], '')}`,
  ].join('<br/><br/>');
}

function collectMissingPageFields(template, variables) {
  const fields = template?.fields || [];
  if (!fields.length) return [];

  const missing = [];
  const seen = new Set();
  fields
    .filter((field) => field.type === 'toggle' && variables?.[field.key] && fieldIsVisible(field, variables))
    .forEach((toggle) => {
      fields
        .filter((field) => field.showWhen?.key === toggle.key && field.showWhen?.equals === true)
        .forEach((field) => {
          if (!isPageNumberField(field)) return;
          if (!fieldIsVisible(field, variables)) return;
          if (fieldHasValue(field, variables)) return;
          if (seen.has(field.key)) return;
          seen.add(field.key);
          missing.push({ key: field.key, label: `${toggle.label}: ${field.label}` });
        });
    });
  return missing;
}

/** Required before Push to Gmail. Copy HTML can skip Subject. Page numbers are not hard-required. */
function collectGmailPushErrors(template, variables, { requireSubject = true } = {}) {
  const fields = template?.fields || [];
  if (!fields.length) return { keys: [], labels: [] };

  const keys = new Set();
  const labels = [];
  const mark = (key, label) => {
    if (key) keys.add(key);
    if (label && !labels.includes(label)) labels.push(label);
  };
  const byKey = Object.fromEntries(fields.map((field) => [field.key, field]));

  if (requireSubject && byKey.subject && !subjectHasContent(variables.subject)) {
    mark('subject', 'Subject');
  }
  if (byKey.recipientName && !String(variables.recipientName || '').trim()) {
    mark('recipientName', 'Recipient name');
  }
  if (byKey.claimantTitle && !claimantTitleCanWait(variables) && titleNeedsChoice(variables.claimantTitle)) {
    mark('claimantTitle', 'Claimant title');
  }
  if (byKey.claimantName && !String(variables.claimantName || '').trim()) {
    mark('claimantName', 'Claimant name');
  }
  if (byKey.caseType && !resolvedCaseType(variables)) {
    mark('caseType', 'Case type');
  }
  fields
    .filter((field) => field.type === 'dependants' && fieldIsVisible(field, variables))
    .forEach((field) => {
      const people = Array.isArray(variables[field.key]) ? variables[field.key] : [];
      if (people.some((person) => dependantIncomplete(field.role, person))) mark(field.key, field.label);
    });

  fields
    .filter((field) => field.type === 'toggle' && variables?.[field.key] && fieldIsVisible(field, variables))
    .forEach((toggle) => {
      let toggleHasGap = false;
      fields
        .filter((field) => field.showWhen?.key === toggle.key && field.showWhen?.equals === true)
        .forEach((field) => {
          if (!fieldIsVisible(field, variables)) return;
          if (field.type === 'toggle') return;
          if (isPageNumberField(field)) return;
          if (!fieldHasValue(field, variables)) {
            mark(field.key, `${toggle.label}: ${field.label}`);
            toggleHasGap = true;
          }
        });
      if (toggleHasGap) mark(toggle.key, toggle.label);
    });

  return { keys: [...keys], labels };
}

/** How many mandatory draft items are still empty (Push-to-Gmail completeness). */
function countRemainingDraftRequirements(template, variables, { requireSubject = true } = {}) {
  const fields = template?.fields || [];
  if (!fields.length) return 0;

  let remaining = 0;
  const byKey = Object.fromEntries(fields.map((field) => [field.key, field]));

  if (requireSubject && byKey.subject && !subjectHasContent(variables.subject)) remaining += 1;
  if (byKey.recipientName && !String(variables.recipientName || '').trim()) remaining += 1;

  if (byKey.claimantTitle && !claimantTitleCanWait(variables) && titleNeedsChoice(variables.claimantTitle)) remaining += 1;
  if (byKey.claimantName && !String(variables.claimantName || '').trim()) remaining += 1;
  if (byKey.caseType && !resolvedCaseType(variables)) remaining += 1;
  fields
    .filter((field) => field.type === 'dependants' && fieldIsVisible(field, variables))
    .forEach((field) => {
      const people = Array.isArray(variables[field.key]) ? variables[field.key] : [];
      people.forEach((person) => { if (dependantIncomplete(field.role, person)) remaining += 1; });
    });

  fields
    .filter((field) => field.type === 'toggle' && variables?.[field.key] && fieldIsVisible(field, variables))
    .forEach((toggle) => {
      fields
        .filter((field) => field.showWhen?.key === toggle.key && field.showWhen?.equals === true)
        .forEach((field) => {
          if (!fieldIsVisible(field, variables)) return;
          if (field.type === 'toggle') return;
          if (isPageNumberField(field)) return;
          if (!fieldHasValue(field, variables)) remaining += 1;
        });
    });

  return remaining;
}

function htmlListWithIdFollowup(items, emptyPlaceholder, gender) {
  return `${htmlList(items, emptyPlaceholder)}${orIdDocumentLine(gender)}`;
}

function editorSignatureHtml() {
  return getSignatureHtml().replace(/^\s*(?:<br\s*\/?>\s*)+/i, '');
}

function normalizePreviewHtml(html) {
  if (typeof document === 'undefined') return String(html ?? '');
  const el = document.createElement('div');
  el.innerHTML = String(html ?? '');
  return el.innerHTML;
}

/** Keep a hand-edited block. Fold in a generated change when its old text is still there once. */
function mergeBlockHtml(userHtml, previousHtml, nextHtml) {
  if (userHtml === previousHtml) return nextHtml;
  if (!previousHtml || previousHtml === nextHtml) return userHtml;

  let start = 0;
  const maxStart = Math.min(previousHtml.length, nextHtml.length);
  while (start < maxStart && previousHtml[start] === nextHtml[start]) start += 1;
  let end = 0;
  while (
    end < maxStart - start &&
    previousHtml[previousHtml.length - 1 - end] === nextHtml[nextHtml.length - 1 - end]
  ) end += 1;

  const oldRight = previousHtml.length - end;
  const newRight = nextHtml.length - end;
  if (start >= oldRight && start >= newRight) return userHtml;

  let padLeft = 0;
  let padRight = 0;
  while (true) {
    const oldSlice = previousHtml.slice(start - padLeft, oldRight + padRight);
    const newSlice = nextHtml.slice(start - padLeft, newRight + padRight);
    if (!oldSlice) return userHtml;
    const count = userHtml.split(oldSlice).length - 1;
    if (count === 1) return userHtml.replace(oldSlice, newSlice);
    if (count === 0) return userHtml;
    const canLeft = start - padLeft > 0;
    const canRight = oldRight + padRight < previousHtml.length && newRight + padRight < nextHtml.length;
    if (!canLeft && !canRight) return userHtml;
    if (canLeft) padLeft += 1;
    if (canRight) padRight += 1;
  }
}

const EMAIL_FONT_STYLE = 'font-family: Verdana, Geneva, sans-serif; font-size: 13px; color: #000; line-height: 1.35;';

function blockMargin(id) {
  return id === 'signature' ? '0' : '0 0 1.15em';
}

function wrapCompiledEmail(subject, parts) {
  const content = (Array.isArray(parts) ? parts : []).filter((part) => part && String(part.html ?? '').length);
  const joined = content.map((part) => part.html).join('<br/><br/>');
  return {
    subject,
    blocks: [
      ...content.map((part) => ({ id: part.id, html: part.html })),
      { id: 'signature', html: editorSignatureHtml() },
    ],
    htmlBody: `<div style="${EMAIL_FONT_STYLE}">${joined}${getSignatureHtml()}</div>`,
  };
}

function paintEmailBlocks(host, blocks, baselines) {
  const existing = new Map();
  host.querySelectorAll(':scope > [data-email-block]').forEach((el) => {
    existing.set(el.dataset.emailBlock, el);
  });

  if (!existing.size && host.textContent && host.textContent.trim()) {
    blocks.forEach((block) => {
      if (block.id === 'signature' || baselines.has(block.id)) return;
      const el = document.createElement('div');
      el.dataset.emailBlock = block.id;
      el.style.margin = blockMargin(block.id);
      el.innerHTML = block.html;
      host.appendChild(el);
      baselines.set(block.id, el.innerHTML);
    });
    return;
  }

  const seen = new Set();
  blocks.forEach((block) => {
    seen.add(block.id);
    const nextNorm = normalizePreviewHtml(block.html);
    let el = existing.get(block.id);
    if (!el) {
      el = document.createElement('div');
      el.dataset.emailBlock = block.id;
      el.style.margin = blockMargin(block.id);
      el.innerHTML = block.html;
      host.appendChild(el);
      baselines.set(block.id, el.innerHTML);
      return;
    }
    el.style.margin = blockMargin(block.id);
    const previous = baselines.get(block.id);
    const userHtml = el.innerHTML;
    if (previous == null || userHtml === previous) {
      if (userHtml !== nextNorm) el.innerHTML = block.html;
      baselines.set(block.id, el.innerHTML);
    } else {
      const merged = mergeBlockHtml(userHtml, previous, nextNorm);
      if (merged !== userHtml) el.innerHTML = merged;
      baselines.set(block.id, nextNorm);
    }
  });

  existing.forEach((el, id) => {
    if (!seen.has(id)) {
      el.remove();
      baselines.delete(id);
    }
  });

  const ordered = blocks
    .map((block) => host.querySelector(`:scope > [data-email-block="${CSS.escape(block.id)}"]`))
    .filter(Boolean);
  const current = [...host.querySelectorAll(':scope > [data-email-block]')];
  const sameOrder = current.length === ordered.length && current.every((el, index) => el === ordered[index]);
  if (!sameOrder) ordered.forEach((el) => host.appendChild(el));
}

function mountEmailPreview(root, blocks, baselines, { replace }) {
  let host = root.querySelector(':scope > [data-email-root]');
  const rootText = (root.textContent || '').trim();
  if (replace || (!host && !rootText)) {
    root.innerHTML = `<div data-email-root="1" style="${EMAIL_FONT_STYLE}"></div>`;
    host = root.querySelector(':scope > [data-email-root]');
    if (replace) baselines.clear();
  } else if (!host) {
    const previousIds = new Set(baselines.keys());
    blocks.forEach((block) => {
      if (block.id === 'signature' || previousIds.has(block.id)) return;
      const el = document.createElement('div');
      el.dataset.emailBlock = block.id;
      el.style.margin = blockMargin(block.id);
      el.innerHTML = block.html;
      root.appendChild(el);
      baselines.set(block.id, el.innerHTML);
    });
    return;
  }
  paintEmailBlocks(host, blocks, baselines);
}

function signatureExportHtml(el) {
  if (el.innerHTML === normalizePreviewHtml(editorSignatureHtml())) return getSignatureHtml();
  const trimmed = el.innerHTML.trim();
  if (/^(?:<br\s*\/?>\s*){2,}/i.test(trimmed)) return trimmed;
  return `<br><br>${trimmed}`;
}

function serializeEmailPreview(root, fallbackHtml) {
  if (!root) return fallbackHtml || '';
  const host = root.querySelector(':scope > [data-email-root]');
  const blocks = host ? [...host.querySelectorAll(':scope > [data-email-block]')] : [];
  if (!blocks.length) return root.innerHTML || fallbackHtml || '';
  const content = blocks
    .filter((el) => el.dataset.emailBlock !== 'signature')
    .map((el) => el.innerHTML.trim())
    .filter(Boolean)
    .join('<br/><br/>');
  const signature = blocks.find((el) => el.dataset.emailBlock === 'signature');
  const signatureHtml = signature ? signatureExportHtml(signature) : getSignatureHtml();
  return `<div style="${EMAIL_FONT_STYLE}">${content}${signatureHtml}</div>`;
}

function extractPlaceholderKeys(text) {
  const keys = [];
  const regex = /<<([^>]+)>>/g;
  let match;
  while ((match = regex.exec(text || '')) !== null) {
    if (!keys.includes(match[1])) keys.push(match[1]);
  }
  return keys;
}

function initialVariables(template) {
  if (template.fields) {
    const vars = {};
    template.fields.forEach((field) => {
      if (field.type === 'lines') vars[field.key] = Array.isArray(field.default) && field.default.length ? [...field.default] : [''];
      else if (field.type === 'dependants') vars[field.key] = [];
      else if (field.type === 'toggle') vars[field.key] = Boolean(field.default);
      else vars[field.key] = field.default ?? '';
    });
    if (template.id === 'draft-master-loe') vars.earningsOrder = [...DEFAULT_EARNINGS_ORDER];
    const blockKeys = templateBlockKeys(template);
    vars.blockOrder = template.id === 'draft-master-los'
      ? normalizeBlockOrder([
        'secAccident', 'secLosFormal', 'secLosInformal', 'secLosPayslips', 'secLosDeathCert',
        'secLosClearerDeath', 'adults', 'children', 'secUnclearId', 'secIpDocs', 'secInstructionDocs',
      ], blockKeys)
      : blockKeys;
    return vars;
  }
  const keys = [...extractPlaceholderKeys(template.subject), ...extractPlaceholderKeys(template.body)];
  const vars = {};
  keys.forEach((key) => {
    vars[key] = '';
  });
  return vars;
}

function compilePlaceholderTemplate(template, variables) {
  let compSubject = template.subject;
  let compBody = template.body;

  Object.keys(variables).forEach((key) => {
    const val = variables[key] || `[${key}]`;
    const replaceRegex = new RegExp(`<<${key}>>`, 'g');
    compSubject = compSubject.replace(replaceRegex, val);
    compBody = compBody.replace(replaceRegex, val);
  });

  return {
    subject: compSubject,
    parts: [{ id: 'body', html: compBody.replace(/\n/g, '<br/>') }],
  };
}

const ATTORNEY_FIELD = { key: 'attorneyFirstName', label: 'Attorney first name', type: 'text', placeholder: 'e.g. Ntembeko' };
const CLAIMANT_FIELD = { key: 'claimantFullName', label: 'Claimant full name', type: 'text', placeholder: 'e.g. Arnold Moses Monashane' };
const GENDER_FIELD = { key: 'gender', label: 'Gender', type: 'select', options: GENDER_OPTIONS };
const EARNINGS_DOCUMENT_PRESETS = [
  { label: 'Payslips', value: 'Payslips dated: ' },
  { label: 'Bank statements', value: 'Bank statements for the period: ' },
  { label: 'Affidavit', value: 'Affidavit confirming earnings' },
];

const TEMPLATES = [
  {
    id: 'draft-master-loe',
    name: '(DRAFT) Master LOE',
    menuLabel: 'Master LOE Draft',
    intro: 'Case type stays RAF unless you choose General Damages, Wrongful Arrest, Personal Injury, or type another type. Tick only the blocks this email needs. The notes below stay out of the draft. A block that starts with “Also” uses that word only when another request is already above it; otherwise it starts with “Kindly” or “In accordance”. The 24-hour close is always included. Unclear ID and Instruction letter documents are their own blocks. Each earnings block includes the Kubheka paragraph in its own place. A block you tick moves up with the blocks already ticked, and the next one you tick sits underneath them. Drag a block by its handle to change that order.',
    fields: [
      {
        key: 'subject',
        label: 'Subject',
        type: 'text',
        default: '(DRAFT) ',
        placeholder: '(DRAFT) paste the rest of the subject…',
        guidance: '(DRAFT) is filled for you. Paste the rest of the subject after it. Required for Push to Gmail; Copy HTML does not need it.',
      },
      { key: 'recipientName', label: 'Recipient name', type: 'text', placeholder: 'e.g. Ntembeko' },
      {
        key: 'audience',
        label: 'Opening',
        type: 'select',
        default: 'attorneys',
        guidance: 'Loss of Earnings openings. Only one is used in the draft.',
        options: [
          { value: 'attorneys', label: 'Loss of Earnings — instructing attorneys' },
          { value: 'ip', label: 'Loss of Earnings — IP or others' },
        ],
      },
      {
        key: 'caseType',
        label: 'Case type',
        type: 'caseType',
        default: 'RAF',
        guidance: 'RAF keeps the Loss of Earnings thank-you. Any other type is written into the thank-you. The first option lets you type a new case type.',
      },
      {
        key: 'claimantTitle',
        label: 'Title',
        type: 'select',
        default: 'Mr/Ms',
        row: 'claimant',
        edge: true,
        options: [
          { value: 'Mr/Ms', label: 'Mr/Ms' },
          { value: 'Mr', label: 'Mr' },
          { value: 'Ms', label: 'Ms' },
          { value: 'Mrs', label: 'Mrs' },
        ],
      },
      {
        key: 'claimantName',
        label: 'Claimant',
        type: 'text',
        placeholder: 'e.g. Tanaka Christopher Mokgoro',
        row: 'claimant',
      },
      {
        key: 'attorneyFirm',
        label: 'On behalf of',
        type: 'text',
        placeholder: 'e.g. Yonela Bodlani Attorneys',
        showWhen: { key: 'audience', equals: 'ip' },
        guidance: 'Written into the IP or others greeting only.',
      },
      {
        key: 'secNoIp',
        label: 'No IP report',
        type: 'toggle',
        guidance: 'Use if no Industrial Psychologist report was provided.',
        loeOnly: true,
      },
      {
        key: 'secAccident',
        label: 'Confirm the date of accident',
        type: 'toggle',
        guidance: 'Use to confirm the date of accident.',
        loeOnly: true,
      },
      {
        key: 'accidentOt',
        label: 'Accident date A',
        type: 'text',
        placeholder: 'e.g. 14 July 2020',
        row: 'accident-a',
        showWhen: { key: 'secAccident', equals: true },
        nested: true,
        loeOnly: true,
      },
      reportSourceField('accidentOtSource', 'Source A', 'OT report', {
        row: 'accident-a',
        showWhen: { key: 'secAccident', equals: true },
        nested: true,
        loeOnly: true,
        pageKey: 'accidentOtPage',
      }),
      {
        key: 'accidentIp',
        label: 'Accident date B',
        type: 'text',
        placeholder: 'e.g. 13 July 2020',
        row: 'accident-b',
        showWhen: { key: 'secAccident', equals: true },
        nested: true,
        loeOnly: true,
      },
      reportSourceField('accidentIpSource', 'Source B', 'IP report', {
        row: 'accident-b',
        showWhen: { key: 'secAccident', equals: true },
        nested: true,
        loeOnly: true,
        pageKey: 'accidentIpPage',
      }),
      {
        key: 'accidentOtPage',
        label: 'Page A',
        type: 'text',
        placeholder: 'Pg',
        showWhen: { key: 'secAccident', equals: true },
        sameSource: ['accidentOtSource', 'accidentIpSource'],
        nested: true,
        embedded: true,
        loeOnly: true,
      },
      {
        key: 'accidentIpPage',
        label: 'Page B',
        type: 'text',
        placeholder: 'Pg',
        showWhen: { key: 'secAccident', equals: true },
        sameSource: ['accidentOtSource', 'accidentIpSource'],
        nested: true,
        embedded: true,
        loeOnly: true,
      },
      {
        key: 'secDob',
        label: 'Confirm date of birth',
        type: 'toggle',
        guidance: 'Use to confirm a discrepancy in the claimant’s date of birth.',
        loeOnly: true,
      },
      {
        key: 'dobOt',
        label: 'Date of birth A',
        type: 'text',
        placeholder: 'e.g. 4 March 1988',
        row: 'dob-a',
        showWhen: { key: 'secDob', equals: true },
        nested: true,
        loeOnly: true,
      },
      reportSourceField('dobOtSource', 'Source A', 'OT report', {
        row: 'dob-a',
        showWhen: { key: 'secDob', equals: true },
        nested: true,
        loeOnly: true,
        pageKey: 'dobOtPage',
      }),
      {
        key: 'dobIp',
        label: 'Date of birth B',
        type: 'text',
        placeholder: 'e.g. 4 March 1989',
        row: 'dob-b',
        showWhen: { key: 'secDob', equals: true },
        nested: true,
        loeOnly: true,
      },
      reportSourceField('dobIpSource', 'Source B', 'IP report', {
        row: 'dob-b',
        showWhen: { key: 'secDob', equals: true },
        nested: true,
        loeOnly: true,
        pageKey: 'dobIpPage',
      }),
      {
        key: 'dobOtPage',
        label: 'Page A',
        type: 'text',
        placeholder: 'Pg',
        showWhen: { key: 'secDob', equals: true },
        sameSource: ['dobOtSource', 'dobIpSource'],
        nested: true,
        embedded: true,
        loeOnly: true,
      },
      {
        key: 'dobIpPage',
        label: 'Page B',
        type: 'text',
        placeholder: 'Pg',
        showWhen: { key: 'secDob', equals: true },
        sameSource: ['dobOtSource', 'dobIpSource'],
        nested: true,
        embedded: true,
        loeOnly: true,
      },
      {
        key: 'secName',
        label: 'Confirm name or surname spelling',
        type: 'toggle',
        guidance: 'Use to confirm the spelling of the claimant’s name or surname. Starts with “Also, kindly” only when another request is above it.',
        loeOnly: true,
      },
      {
        key: 'nameOt',
        label: 'Spelling A',
        type: 'text',
        placeholder: 'e.g. Nkosi',
        row: 'name-a',
        showWhen: { key: 'secName', equals: true },
        nested: true,
        loeOnly: true,
      },
      reportSourceField('nameOtSource', 'Source A', 'OT report', {
        row: 'name-a',
        showWhen: { key: 'secName', equals: true },
        nested: true,
        loeOnly: true,
        pageKey: 'nameOtPage',
      }),
      {
        key: 'nameIp',
        label: 'Spelling B',
        type: 'text',
        placeholder: 'e.g. Nkosi',
        row: 'name-b',
        showWhen: { key: 'secName', equals: true },
        nested: true,
        loeOnly: true,
      },
      reportSourceField('nameIpSource', 'Source B', 'IP report', {
        row: 'name-b',
        showWhen: { key: 'secName', equals: true },
        nested: true,
        loeOnly: true,
        pageKey: 'nameIpPage',
      }),
      {
        key: 'nameOtPage',
        label: 'Page A',
        type: 'text',
        placeholder: 'Pg',
        showWhen: { key: 'secName', equals: true },
        sameSource: ['nameOtSource', 'nameIpSource'],
        nested: true,
        embedded: true,
        loeOnly: true,
      },
      {
        key: 'nameIpPage',
        label: 'Page B',
        type: 'text',
        placeholder: 'Pg',
        showWhen: { key: 'secName', equals: true },
        sameSource: ['nameOtSource', 'nameIpSource'],
        nested: true,
        embedded: true,
        loeOnly: true,
      },
      {
        key: 'secNameOrder',
        label: 'Order of the claimant’s names',
        type: 'toggle',
        guidance: 'The full names and surname are in an unclear order. Asks for the full names and surname, or the ID.',
        loeOnly: true,
      },
      {
        key: 'secSurname',
        label: 'Discrepancy in the claimant’s surname',
        type: 'toggle',
        guidance: 'Two surname spellings, one from the email and one from the IP report.',
        loeOnly: true,
      },
      {
        key: 'surnameEmail',
        label: 'Surname on the email',
        type: 'text',
        placeholder: 'e.g. Nkosi',
        showWhen: { key: 'secSurname', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'surnameIp',
        label: 'Surname in the IP report',
        type: 'text',
        placeholder: 'e.g. Nkosii',
        showWhen: { key: 'secSurname', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'secPayslips',
        label: 'Clearer payslips or bank statements',
        type: 'toggle',
        guidance: 'Use when the payslips or bank statements provided are illegible.',
        loeOnly: true,
      },
      {
        key: 'clearerDocs',
        label: 'Which documents',
        type: 'select',
        default: 'payslips',
        showWhen: { key: 'secPayslips', equals: true },
        nested: true,
        loeOnly: true,
        options: [
          { value: 'payslips', label: 'Payslips' },
          { value: 'bank statements', label: 'Bank statements' },
          { value: 'payslips and bank statements', label: 'Payslips and bank statements' },
        ],
      },
      {
        key: 'secClearerReport',
        label: 'Clearer copies of documents',
        type: 'toggle',
        guidance: 'Asks for clearer copies of documents named in the report. This is separate from clearer payslips.',
        loeOnly: true,
      },
      {
        key: 'clearerReportDocs',
        label: 'Documents',
        type: 'lines',
        placeholder: 'e.g. Hospital records',
        guidance: 'Each line is a document in the report that needs a clearer copy.',
        showWhen: { key: 'secClearerReport', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'secUnclearId',
        label: 'Unclear ID',
        type: 'toggle',
        guidance: 'Asks for a clearer copy of an illegible ID. One name stays a sentence. Add a line for each extra person.',
        loeOnly: true,
      },
      {
        key: 'idNames',
        label: 'Illegible IDs',
        type: 'lines',
        placeholder: 'e.g. LP Masombuka',
        guidance: 'The person named on the ID. This can differ from the claimant.',
        showWhen: { key: 'secUnclearId', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'secInstructionDocs',
        label: 'Instruction letter documents',
        type: 'toggle',
        guidance: 'Asks for the documents named in the instruction letter, then notes that the calculation depends on them.',
        loeOnly: true,
      },
      {
        key: 'instructionDocs',
        label: 'Documents',
        type: 'lines',
        placeholder: 'e.g. Payslips.',
        guidance: 'Each line is a document mentioned in the instruction letter.',
        showWhen: { key: 'secInstructionDocs', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'secFormal',
        label: 'Formal earnings proof',
        type: 'toggle',
        guidance: 'Use to obtain proof of earnings for formal employment. Kubheka sits after the earnings note and before the acceptable-proof list. When informal earnings is also on, Kubheka stays only in the upper earnings block.',
        loeOnly: true,
      },
      {
        key: 'secFormalDocs',
        label: 'Documents referenced in the IP report',
        type: 'toggle',
        guidance: 'Optional. Leave this off to leave that document list out of the draft.',
        showWhen: { key: 'secFormal', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'formalDocs',
        label: 'Documents',
        type: 'lines',
        placeholder: 'Type a document from the IP report…',
        presets: EARNINGS_DOCUMENT_PRESETS,
        showWhen: { key: 'secFormalDocs', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'formalEarnings',
        label: 'Formal earnings and period',
        type: 'text',
        placeholder: 'e.g. R3 000 per month while working as a Domestic worker for Ms Zungu until the date of the accident',
        showWhen: { key: 'secFormal', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'secInformal',
        label: 'Informal earnings proof',
        type: 'toggle',
        guidance: 'Use to ask for proof of earnings for informal or self-employed work. Kubheka sits at the start of this block, then any IP document list, then the proof-of-earnings sentence. When formal earnings is above it, Kubheka is left in that upper block only.',
        loeOnly: true,
      },
      {
        key: 'secInformalDocs',
        label: 'Documents referenced in the IP report',
        type: 'toggle',
        guidance: 'Optional. Leave this off to leave that document list out of the draft.',
        showWhen: { key: 'secInformal', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'informalDocs',
        label: 'Documents',
        type: 'lines',
        placeholder: 'Type a document from the IP report…',
        presets: EARNINGS_DOCUMENT_PRESETS,
        showWhen: { key: 'secInformalDocs', equals: true },
        nested: true,
        loeOnly: true,
      },
      {
        key: 'informalRequest',
        label: 'Informal earnings request',
        type: 'textarea',
        default: INFORMAL_REQUEST_DEFAULT,
        placeholder: INFORMAL_REQUEST_DEFAULT,
        guidance: 'This sentence is written into the draft as you type it.',
        showWhen: { key: 'secInformal', equals: true },
        nested: true,
        loeOnly: true,
      },
      ...SHARED_REQUEST_BLOCKS,
    ],
    compile(vars) {
      const recipient = escapeHtml(filled(vars.recipientName, 'XXXXX'));
      const claimant = masterClaimantHtml(vars);
      const parts = [];
      const add = (id, html) => { parts.push({ id, html }); };
      add('greeting', `Dear ${recipient}`);

      const matter = escapeHtml(rafMatter(vars) ? 'Loss of Earnings' : (resolvedCaseType(vars) || '[Case type]'));
      if (vars.audience === 'ip') {
        const firm = escapeHtml(filled(vars.attorneyFirm, 'XXXXX Attorneys'));
        add('opening', `Kindly note that we are undertaking ${matter} Calculations for ${claimant} on behalf of <strong>${firm}</strong>.`);
      } else if (rafMatter(vars)) {
        add('opening', `Thank you for requesting a Loss of Earnings calculation for ${claimant}.`);
      } else {
        add('opening', `Thank you for requesting a ${matter} calculation for ${claimant}.`);
      }

      let hasPriorRequest = false;
      const pushRequest = (id, html) => {
        add(id, html);
        hasPriorRequest = true;
      };

      const loeKeys = [
        'secNoIp', 'secAccident', 'secDob', 'secName', 'secNameOrder', 'secSurname',
        'secPayslips', 'secClearerReport', 'secUnclearId', 'secInstructionDocs',
        'secFormal', 'secInformal',
        'secOutstanding', 'secGender', 'secMissingDate', 'secLink',
      ];
      const loeOrder = normalizeBlockOrder(vars.blockOrder, loeKeys);
      const topEarningsKey = loeOrder.find((key) => (
        (key === 'secFormal' && vars.secFormal) || (key === 'secInformal' && vars.secInformal)
      ));
      const topEarnings = topEarningsKey === 'secFormal' ? 'formal' : topEarningsKey === 'secInformal' ? 'informal' : '';
      const idRuns = idConfirmRunMap(loeOrder, vars);
      const sharesIdLine = (key) => (idRuns.get(key)?.size || 0) >= 2;

      const buildFormalEarnings = () => {
        if (!vars.secFormal) return '';
        const chunks = [];
        if (vars.secFormalDocs) {
          chunks.push(`${requestLead(hasPriorRequest)} assist us by providing the following documents referenced in the IP report:${htmlList(vars.formalDocs, '[Document referenced in the IP report]')}`);
        }
        chunks.push(`We note that the claimant was earning the following:${htmlList([withPeriod(filled(vars.formalEarnings, '[earnings description]'))], '[earnings description]')}`);
        if (topEarnings === 'formal') chunks.push(kubhekaParagraph(hasPriorRequest));
        chunks.push(`Acceptable proof of earnings may include:${htmlList(FORMAL_EARNINGS_PROOF, '')}`);
        return chunks.join('<br/><br/>');
      };

      const buildInformalEarnings = () => {
        if (!vars.secInformal) return '';
        const chunks = [];
        if (topEarnings === 'informal') chunks.push(kubhekaParagraph(hasPriorRequest));
        if (vars.secInformalDocs) {
          chunks.push(`${requestLead(hasPriorRequest)} assist us by providing the following documents referenced in the IP report:${htmlList(vars.informalDocs, '[Document referenced in the IP report]')}`);
        }
        chunks.push(escapeHtml(filled(vars.informalRequest, INFORMAL_REQUEST_DEFAULT)));
        chunks.push(`Acceptable proof of self-employed earnings if no formal records can be provided may include affidavits or confirmation from:${htmlList(INFORMAL_EARNINGS_PROOF, '')}`);
        return chunks.join('<br/><br/>');
      };

      const emitLoe = {
        secNoIp() {
          if (!vars.secNoIp) return;
          pushRequest('no-ip', [
            `${requestLead(hasPriorRequest)} note that we require an Industrial Psychologist report in order to perform Loss of Earnings calculations.`,
            'Kindly assist by providing an Industrial Psychologist report.',
          ].join('<br/><br/>'));
        },
        secAccident() {
          if (!vars.secAccident) return;
          const sameAccidentSource = sameDocument(vars.accidentOtSource, vars.accidentIpSource);
          pushRequest('accident', `${requestLead(hasPriorRequest)} assist us by confirming the correct date of accident.${htmlRichList([
            boldReportLine(vars.accidentOt, vars.accidentOtSource, '[date]', 'OT report', sameAccidentSource ? vars.accidentOtPage : ''),
            boldReportLine(vars.accidentIp, vars.accidentIpSource, '[date]', 'IP report', sameAccidentSource ? vars.accidentIpPage : ''),
          ])}`);
        },
        secDob() {
          if (!vars.secDob) return;
          const sameDobSource = sameDocument(vars.dobOtSource, vars.dobIpSource);
          pushRequest('dob', `${requestLead(hasPriorRequest)} assist us by confirming the claimant\u2019s date of birth.${htmlRichList([
            boldReportLine(vars.dobOt, vars.dobOtSource, '[date of birth]', 'OT report', sameDobSource ? vars.dobOtPage : ''),
            boldReportLine(vars.dobIp, vars.dobIpSource, '[date of birth]', 'IP report', sameDobSource ? vars.dobIpPage : ''),
          ])}`);
        },
        secName() {
          if (!vars.secName) return;
          const sameNameSource = sameDocument(vars.nameOtSource, vars.nameIpSource);
          const idLine = sharesIdLine('secName') ? '' : orIdDocumentPronoun(masterPronoun(vars));
          pushRequest('name', `${requestLead(hasPriorRequest)} assist us by confirming the correct spelling of the claimant\u2019s name.${htmlRichList([
            boldReportLine(vars.nameOt, vars.nameOtSource, '[spelling]', 'OT report', sameNameSource ? vars.nameOtPage : ''),
            boldReportLine(vars.nameIp, vars.nameIpSource, '[spelling]', 'IP report', sameNameSource ? vars.nameIpPage : ''),
          ])}${idLine}`);
        },
        secNameOrder() {
          if (!vars.secNameOrder) return;
          const pronoun = masterPronoun(vars);
          const idTail = sharesIdLine('secNameOrder') ? '' : `, or alternatively, ${pronoun} ID document`;
          pushRequest('name-order', alsoPrefix(
            hasPriorRequest,
            `The order of ${claimant} full names and surname are unclear. Kindly assist by providing ${claimant}\u2019s full names and surname${idTail}.`,
          ));
        },
        secSurname() {
          if (!vars.secSurname) return;
          const confirm = sharesIdLine('secSurname')
            ? 'Could you please confirm the correct spelling of the claimant\u2019s surname?'
            : 'Could you please confirm the correct spelling of the claimant\u2019s surname, or alternatively provide a copy of their identification documents to verify the correct spelling?';
          pushRequest('surname', `${requestLead(hasPriorRequest)} note that there is a discrepancy in the claimant\u2019s surname:${htmlRichList([
            `<strong>${escapeHtml(filled(vars.surnameEmail, '[surname]'))}</strong> as per the Email`,
            `<strong>${escapeHtml(filled(vars.surnameIp, '[surname]'))}</strong> as per the IP report`,
          ])}<br/><br/>${confirm}`);
        },
        secPayslips() {
          if (!vars.secPayslips) return;
          const documents = {
            payslips: 'payslips',
            'bank statements': 'bank statements',
            'payslips and bank statements': 'payslips and bank statements',
          }[vars.clearerDocs] || 'payslips';
          pushRequest('payslips', `The ${documents} provided for ${claimant} are illegible. Will you please provide clearer copies of all ${documents} in your possession?`);
        },
        secClearerReport() {
          if (!vars.secClearerReport) return;
          pushRequest('clearer-report', alsoPrefix(
            hasPriorRequest,
            `If possible, kindly assist us by providing clearer copies of the following documents referenced in your report:${htmlList(vars.clearerReportDocs, '[Document referenced in the report]')}`,
          ));
        },
        secUnclearId() {
          if (!vars.secUnclearId) return;
          pushRequest('unclear-id', clearerIdRequest(vars.idNames, hasPriorRequest));
        },
        secInstructionDocs() {
          if (!vars.secInstructionDocs) return;
          pushRequest('instruction-docs', [
            instructionLetterRequest(vars.instructionDocs, hasPriorRequest),
            DEPENDENCY_NOTE,
          ].join('<br/><br/>'));
        },
        secFormal() {
          const html = buildFormalEarnings();
          if (html) pushRequest('earnings-formal', html);
        },
        secInformal() {
          const html = buildInformalEarnings();
          if (html) pushRequest('earnings-informal', html);
        },
        ...legacyBlockHandlers(vars, claimant, () => hasPriorRequest, pushRequest),
      };
      loeOrder.forEach((key) => {
        emitLoe[key]?.();
        const run = idRuns.get(key);
        if (run?.last && run.size >= 2) {
          pushRequest(`id-document-${key}`, orIdDocumentPronoun(masterPronoun(vars)));
        }
      });


      add('turnaround', TURNAROUND);
      add('signoff', SIGN_OFF);

      const generatedSubject = draftSubject(this.name, masterClaimantLabel(vars));
      const typedSubject = String(vars.subject || '').trim();
      return {
        subject: subjectHasContent(typedSubject) ? typedSubject : generatedSubject,
        parts,
      };
    },
  },
  {
    id: 'draft-master-los',
    name: '(DRAFT) Master LOS',
    menuLabel: 'Master LOS Draft',
    intro: 'Case type stays RAF unless you choose General Damages, Wrongful Arrest, Personal Injury, or type another type. The 24-hour close is always included. The thank-you is for the dependants. Deceased, adult, and child requests follow the LOS matrix. A later request starts with “Also”. Unclear deceased ID and Instruction letter documents stay available. Page numbers appear when both accident dates come from the same document. A block you tick moves up with the blocks already ticked, and the next one you tick sits underneath them. Drag a block by its handle to change that order.',
    fields: [
      {
        key: 'subject',
        label: 'Subject',
        type: 'text',
        default: '(DRAFT) ',
        placeholder: '(DRAFT) paste the rest of the subject…',
        guidance: '(DRAFT) is filled for you. Paste the rest of the subject after it. Required for Push to Gmail; Copy HTML does not need it.',
      },
      { key: 'recipientName', label: 'Recipient name', type: 'text', placeholder: 'e.g. Ntembeko' },
      {
        key: 'audience',
        label: 'Opening',
        type: 'select',
        default: 'attorneys',
        guidance: 'The thank-you goes to the instructing attorneys. The other opening is for an IP or someone else.',
        options: [
          { value: 'attorneys', label: 'Loss of Support — instructing attorneys' },
          { value: 'ip', label: 'Loss of Support — IP or others' },
        ],
      },
      {
        key: 'draftStage',
        label: 'Draft',
        type: 'select',
        default: 'first',
        showWhen: { key: 'audience', equals: 'attorneys' },
        options: [
          { value: 'first', label: 'First draft' },
          { value: 'followup', label: 'Follow-up' },
        ],
        guidance: 'Follow-up thanks them for their response instead of the first request.',
      },
      {
        key: 'caseType',
        label: 'Case type',
        type: 'caseType',
        default: 'RAF',
        guidance: 'RAF keeps the Loss of Support thank-you. Any other type is written into the thank-you. The first option lets you type a new case type.',
      },
      {
        key: 'claimantTitle',
        label: 'Title',
        type: 'select',
        default: 'Ms',
        row: 'claimant',
        edge: true,
        options: [
          { value: 'Mr/Ms', label: 'Mr/Ms' },
          { value: 'Mr', label: 'Mr' },
          { value: 'Ms', label: 'Ms' },
          { value: 'Mrs', label: 'Mrs' },
        ],
      },
      {
        key: 'claimantName',
        label: 'Claimant',
        type: 'text',
        placeholder: 'e.g. Tanaka Christopher Mokgoro',
        row: 'claimant',
      },
      {
        key: 'attorneyFirm',
        label: 'Attorney firm',
        type: 'text',
        placeholder: 'e.g. Yonela Bodlani Attorneys',
        showWhen: { key: 'audience', equals: 'ip' },
        guidance: 'Written into the IP or others greeting only.',
      },
      {
        key: 'secAccident',
        label: 'Confirm the date of accident',
        type: 'toggle',
        guidance: 'Use to confirm the date of accident.',
      },
      {
        key: 'accidentOt',
        label: 'Accident date A',
        type: 'text',
        placeholder: 'e.g. 14 July 2020',
        row: 'accident-a',
        showWhen: { key: 'secAccident', equals: true },
        nested: true,
      },
      reportSourceField('accidentOtSource', 'Source A', 'Post-mortem report', {
        row: 'accident-a',
        showWhen: { key: 'secAccident', equals: true },
        nested: true,
        options: LOS_SOURCES,
        pageKey: 'accidentOtPage',
      }),
      {
        key: 'accidentIp',
        label: 'Accident date B',
        type: 'text',
        placeholder: 'e.g. 13 July 2020',
        row: 'accident-b',
        showWhen: { key: 'secAccident', equals: true },
        nested: true,
      },
      reportSourceField('accidentIpSource', 'Source B', 'IP report', {
        row: 'accident-b',
        showWhen: { key: 'secAccident', equals: true },
        nested: true,
        options: LOS_SOURCES,
        pageKey: 'accidentIpPage',
      }),
      {
        key: 'accidentOtPage',
        label: 'Page A',
        type: 'text',
        placeholder: 'Pg',
        showWhen: { key: 'secAccident', equals: true },
        sameSource: ['accidentOtSource', 'accidentIpSource'],
        nested: true,
        embedded: true,
      },
      {
        key: 'accidentIpPage',
        label: 'Page B',
        type: 'text',
        placeholder: 'Pg',
        showWhen: { key: 'secAccident', equals: true },
        sameSource: ['accidentOtSource', 'accidentIpSource'],
        nested: true,
        embedded: true,
      },
      {
        key: 'secLosFormal',
        label: 'Formal proof of earnings',
        type: 'toggle',
        guidance: 'Asks for independent proof of the deceased’s earnings, including payslips, bank statements, an employer certificate, or an affidavit.',
      },
      {
        key: 'secLosInformal',
        label: 'Informal proof of earnings',
        type: 'toggle',
        guidance: 'Asks for client and competitor affidavits for the deceased’s self-employment.',
      },
      {
        key: 'secLosPayslips',
        label: 'Clearer payslips',
        type: 'toggle',
        guidance: 'Use when some of the deceased’s payslips are illegible.',
      },
      {
        key: 'secLosDeathCert',
        label: 'Death certificate',
        type: 'toggle',
        guidance: 'Asks for the deceased’s death certificate.',
      },
      {
        key: 'secLosClearerDeath',
        label: 'Clearer death certificate',
        type: 'toggle',
        guidance: 'Use when the death certificate on file is illegible.',
      },
      {
        key: 'adults',
        label: 'Adult dependants',
        type: 'dependants',
        role: 'adult',
        max: 3,
        guidance: 'Up to 3 adults. All queries already includes residing and claiming, so those two are left out when All queries is ticked.',
      },
      {
        key: 'children',
        label: 'Child dependants',
        type: 'dependants',
        role: 'child',
        max: 8,
        guidance: 'Up to 8 children. Birth certificate, a clearer copy, and an extended dependency age.',
      },
      {
        key: 'secUnclearId',
        label: 'Unclear deceased ID',
        type: 'toggle',
        guidance: 'Asks for a clearer copy of an illegible ID. One name stays a sentence. Add a line for each extra person.',
      },
      {
        key: 'idNames',
        label: 'Illegible IDs',
        type: 'lines',
        placeholder: 'e.g. LP Masombuka',
        guidance: 'The person named on the ID. This can differ from the claimant.',
        showWhen: { key: 'secUnclearId', equals: true },
        nested: true,
      },
      {
        key: 'secInstructionDocs',
        label: 'Instruction letter documents',
        type: 'toggle',
        guidance: 'Asks for the documents named in the instruction letter, then notes that the calculation depends on them.',
      },
      {
        key: 'instructionDocs',
        label: 'Documents',
        type: 'lines',
        placeholder: 'e.g. Deceased payslips.',
        guidance: 'Each line is a document mentioned in the instruction letter.',
        showWhen: { key: 'secInstructionDocs', equals: true },
        nested: true,
      },
      {
        key: 'secIpDocs',
        label: 'Dependants documents',
        type: 'toggle',
        guidance: 'Asks for the documents in the IP report, then notes that the calculation depends on them.',
      },
      {
        key: 'ipDocs',
        label: 'Documents',
        type: 'lines',
        placeholder: 'Type a document from the IP report…',
        showWhen: { key: 'secIpDocs', equals: true },
        nested: true,
        default: [
          'Copy of payslip.',
          'Copy of the deceased’s death certificate.',
          'Copy of the post-mortem report.',
        ],
      },
      ...SHARED_REQUEST_BLOCKS,
    ],
    compile(vars) {
      const recipient = escapeHtml(filled(vars.recipientName, 'XXXXX'));
      const claimant = masterClaimantHtml(vars);
      const parts = [];
      const add = (id, html) => { parts.push({ id, html }); };
      add('greeting', `Dear ${recipient}`);
      let hasPriorRequest = false;
      const matter = escapeHtml(rafMatter(vars) ? 'Loss of Support' : (resolvedCaseType(vars) || '[Case type]'));
      if (vars.audience === 'ip') {
        const firm = escapeHtml(filled(vars.attorneyFirm, 'XXXXX Attorneys'));
        add('opening', `Kindly note that we are undertaking ${matter} Calculations for ${claimant} on behalf of <strong>${firm}</strong>.`);
      } else if (!rafMatter(vars) && vars.draftStage === 'followup') {
        add('opening', `Thank you for your response regarding the ${matter} calculations for ${claimant}.`);
      } else if (!rafMatter(vars)) {
        add('opening', `Thank you for requesting a ${matter} calculation for ${claimant}.`);
      } else if (vars.draftStage === 'followup') {
        add('opening', `Thank you for your response regarding the Loss of Support calculations for the dependants of ${claimant}.`);
      } else {
        add('opening', `Thank you for requesting a Loss of Support calculation for the dependants of ${claimant}.`);
      }
      const deceasedPronouns = titlePronouns(vars.claimantTitle);
      const push = (id, html) => {
        add(id, html);
        hasPriorRequest = true;
      };
      const losKeys = [
        'secAccident', 'secLosFormal', 'secLosInformal', 'secLosPayslips', 'secLosDeathCert',
        'secLosClearerDeath', 'adults', 'children', 'secUnclearId', 'secInstructionDocs', 'secIpDocs',
        'secOutstanding', 'secGender', 'secMissingDate', 'secLink',
      ];
      const losOrder = normalizeBlockOrder(vars.blockOrder, losKeys);
      const dependencyAfter = losOrder.filter((key) => (
        (key === 'secIpDocs' && vars.secIpDocs) || (key === 'secInstructionDocs' && vars.secInstructionDocs)
      )).pop();
      const emitLos = {
        secAccident() {
          if (!vars.secAccident) return;
          const sameAccidentSource = sameDocument(vars.accidentOtSource, vars.accidentIpSource);
          push('accident', `${requestLead(hasPriorRequest)} assist us by confirming the correct date of accident.${htmlRichList([
            boldReportLine(vars.accidentOt, vars.accidentOtSource, '[date]', 'Post-mortem report', sameAccidentSource ? vars.accidentOtPage : ''),
            boldReportLine(vars.accidentIp, vars.accidentIpSource, '[date]', 'IP report', sameAccidentSource ? vars.accidentIpPage : ''),
          ])}`);
        },
        secLosFormal() {
          if (vars.secLosFormal) push('formal', losFormalEarnings(claimant, deceasedPronouns, hasPriorRequest));
        },
        secLosInformal() {
          if (vars.secLosInformal) push('informal', losInformalEarnings(hasPriorRequest));
        },
        secLosPayslips() {
          if (vars.secLosPayslips) {
            push('payslips', alsoPrefix(hasPriorRequest, `Some of the payslips provided for ${claimant} are illegible. Will you please be able to provide us with clearer copies of all payslips in your possession?`));
          }
        },
        secLosDeathCert() {
          if (vars.secLosDeathCert) push('death-cert', `${requestLead(hasPriorRequest)} provide the Death Certificate of ${claimant}.`);
        },
        secLosClearerDeath() {
          if (vars.secLosClearerDeath) push('clearer-death', `${requestLead(hasPriorRequest)} provide a clearer copy of the Death Certificate for ${claimant}.`);
        },
        adults() {
          (Array.isArray(vars.adults) ? vars.adults : []).forEach((person, index) => {
            const nameHtml = boldPerson(person, { titled: true });
            const pronouns = titlePronouns(person?.title);
            if (person?.outstandingId) push(`adult-${index}-id`, `${requestLead(hasPriorRequest)} provide the ID document of ${nameHtml}.`);
            if (person?.clearerId) push(`adult-${index}-clearer`, `${requestLead(hasPriorRequest)} provide a clearer copy of ${nameHtml}\u2019s ID document as the current one is illegible.`);
            if (person?.allQueries) push(`adult-${index}-queries`, losAllQueries(nameHtml, pronouns, hasPriorRequest));
            else {
              if (person?.residing) push(`adult-${index}-residing`, `${requestLead(hasPriorRequest)} assist us by confirming if ${nameHtml} resided with the deceased.`);
              if (person?.claiming) push(`adult-${index}-claiming`, `${requestLead(hasPriorRequest)} assist us by confirming if ${nameHtml} is also claiming for Loss of Support.`);
            }
          });
        },
        children() {
          (Array.isArray(vars.children) ? vars.children : []).forEach((person, index) => {
            const nameHtml = boldPerson(person);
            if (person?.outstandingBirth) push(`child-${index}-birth`, `${requestLead(hasPriorRequest)} provide the Birth Certificate of ${nameHtml}.`);
            if (person?.clearerBirth) push(`child-${index}-clearer`, `${requestLead(hasPriorRequest)} provide a clearer copy of ${nameHtml}\u2019s Birth Certificate as the current one is illegible.`);
            if (person?.extendAge) push(`child-${index}-age`, losExtendAge(nameHtml, hasPriorRequest));
          });
        },
        secUnclearId() {
          if (!vars.secUnclearId) return;
          push('unclear-id', clearerIdRequest(vars.idNames, hasPriorRequest));
        },
        secIpDocs() {
          if (!vars.secIpDocs) return;
          push('ip-docs', `${requestLead(hasPriorRequest)} assist us by providing the following documents referenced in the IP report:${htmlList(vars.ipDocs, '[Document referenced in the IP report]')}`);
          if (dependencyAfter === 'secIpDocs') add('dependency', DEPENDENCY_NOTE);
        },
        secInstructionDocs() {
          if (!vars.secInstructionDocs) return;
          push('instruction-docs', instructionLetterRequest(vars.instructionDocs, hasPriorRequest));
          if (dependencyAfter === 'secInstructionDocs') add('dependency', DEPENDENCY_NOTE);
        },
        ...legacyBlockHandlers(vars, claimant, () => hasPriorRequest, push),
      };
      const losIdRuns = idConfirmRunMap(losOrder, vars);
      losOrder.forEach((key) => {
        emitLos[key]?.();
        const run = losIdRuns.get(key);
        if (run?.last && run.size >= 2) {
          push(`id-document-${key}`, orIdDocumentPronoun(masterPronoun(vars)));
        }
      });
      add('turnaround', TURNAROUND);
      add('signoff', SIGN_OFF);
      const generatedSubject = draftSubject(this.name, masterClaimantLabel(vars));
      const typedSubject = String(vars.subject || '').trim();
      return {
        subject: subjectHasContent(typedSubject) ? typedSubject : generatedSubject,
        parts,
      };
    },
  },
];

const PREVIEW_HTML_LOCK = { __html: '' };

const EditablePreview = memo(function EditablePreview({ blocks, epoch, previewRef }) {
  const baselines = useRef(new Map());
  const epochSeen = useRef(null);

  useEffect(() => {
    const node = previewRef.current;
    if (!node || !blocks) return;
    const replace = epochSeen.current !== epoch;
    epochSeen.current = epoch;
    mountEmailPreview(node, blocks, baselines.current, { replace });
  }, [blocks, epoch, previewRef]);

  return (
    <div
      ref={previewRef}
      className="email-preview-body p-8 pt-3 text-sm text-black leading-relaxed min-h-[400px] outline-none"
      contentEditable
      suppressContentEditableWarning
      dangerouslySetInnerHTML={PREVIEW_HTML_LOCK}
      spellCheck
      aria-label="Email text"
    />
  );
});

const EMAIL_SPLIT_KEY = 'all4one_email_inputs_width';

function readEmailInputsWidth() {
  const saved = Number(localStorage.getItem(EMAIL_SPLIT_KEY));
  return Number.isFinite(saved) && saved >= 280 ? saved : 380;
}

function readGmailHint() {
  if (gmailSessionNeedsRenewSoon()) return 'expires-soon';
  if (hasPriorGmailGrant() && !isGmailConnected()) return 'reconnect';
  return '';
}

export default function EmailEngine() {
  const [selectedTemplateId, setSelectedTemplateId] = useState(TEMPLATES[0].id);
  const [variables, setVariables] = useState(() => initialVariables(TEMPLATES[0]));
  const [parsedKeys, setParsedKeys] = useState(() => ({
    subject: extractPlaceholderKeys(TEMPLATES[0].subject),
    body: extractPlaceholderKeys(TEMPLATES[0].body),
  }));
  const [status, setStatus] = useState({ msg: '', type: '' });
  const [isPushing, setIsPushing] = useState(false);
  const [gmailLinked, setGmailLinked] = useState(() => isGmailConnected());
  const [gmailHint, setGmailHint] = useState('');
  const gmailHintRef = useRef('');
  const [sourceMode, setSourceMode] = useState({});
  const [blockingKeys, setBlockingKeys] = useState([]);
  const [openingOpen, setOpeningOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [blockPreview, setBlockPreview] = useState(null);
  const [dragOverId, setDragOverId] = useState('');
  const [dragAfter, setDragAfter] = useState(false);
  const [dragGhost, setDragGhost] = useState(null);
  const dragRef = useRef({ from: '', over: '', after: false });
  const ghostElRef = useRef(null);
  const templateMenuRef = useRef(null);
  const [recipientConfirm, setRecipientConfirm] = useState('');
  const [pageConfirm, setPageConfirm] = useState(null);
  const [allowEmptyPages, setAllowEmptyPages] = useState(false);
  const [inputsWidth, setInputsWidth] = useState(readEmailInputsWidth);
  const [previewEpoch, setPreviewEpoch] = useState(0);
  const inputsWidthRef = useRef(inputsWidth);
  const previewRef = useRef(null);

  const applyGmailHint = (hint, { announce = false } = {}) => {
    setGmailHint(hint);
    if (!announce || !hint || hint === gmailHintRef.current) {
      gmailHintRef.current = hint;
      return;
    }
    gmailHintRef.current = hint;
    setStatus({
      msg: hint === 'expires-soon'
        ? 'Gmail access expires soon. Click Renew Gmail before it lapses. Google opens only after you click.'
        : 'Gmail session expired. Click Reconnect Gmail when you need drafts. Google opens only after you click.',
      type: 'info',
    });
  };

  useEffect(() => {
    // Email-tab visitors only. Cached token on load; never open Google UI here.
    markEmailSessionVisited();
    setGmailLinked(isGmailConnected());
    applyGmailHint(readGmailHint());
    prepareGmailConnect();
  }, []);

  useEffect(() => {
    let cancel = false;
    // Quiet check only (cached token + userinfo). Never opens Google UI.
    const syncLinkState = async () => {
      if (document.visibilityState !== 'visible') return;
      const ok = await restoreGmailSession();
      if (cancel) return;
      const linked = ok && isGmailConnected();
      setGmailLinked(linked);
      const hint = readGmailHint();
      if (!linked && (hint === 'reconnect' || shouldOfferGmailConnect())) {
        applyGmailHint('reconnect', { announce: true });
        return;
      }
      applyGmailHint(hint, { announce: true });
    };
    syncLinkState();
    document.addEventListener('visibilitychange', syncLinkState);
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setGmailLinked(isGmailConnected());
      applyGmailHint(readGmailHint(), { announce: true });
    }, 60_000);
    return () => {
      cancel = true;
      document.removeEventListener('visibilitychange', syncLinkState);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!status.msg) return undefined;
    const ms = status.type === 'error' ? 8000 : 4000;
    const timer = window.setTimeout(() => setStatus({ msg: '', type: '' }), ms);
    return () => window.clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    if (!templateMenuOpen) return undefined;
    const close = (event) => {
      if (!templateMenuRef.current?.contains(event.target)) setTemplateMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [templateMenuOpen]);

  useEffect(() => {
    if (!blockPreview) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setBlockPreview(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [blockPreview]);

  const selectedTemplate = TEMPLATES.find((t) => t.id === selectedTemplateId) || TEMPLATES[0];

  useEffect(() => {
    const template = TEMPLATES.find(t => t.id === selectedTemplateId) || TEMPLATES[0];

    if (template.fields) {
      setParsedKeys({ subject: [], body: [] });
      setVariables(initialVariables(template));
      setSourceMode({});
      setBlockingKeys([]);
      setOpeningOpen(false);
      setRecipientConfirm('');
      setPageConfirm(null);
      setAllowEmptyPages(false);
      setPreviewEpoch((epoch) => epoch + 1);
      setInfoOpen(false);
      setTemplateMenuOpen(false);
      setBlockPreview(null);
      setStatus({ msg: '', type: '' });
      return;
    }

    setParsedKeys({
      subject: extractPlaceholderKeys(template.subject),
      body: extractPlaceholderKeys(template.body),
    });
    setVariables(initialVariables(template));
    setSourceMode({});
    setBlockingKeys([]);
    setOpeningOpen(false);
    setRecipientConfirm('');
    setPageConfirm(null);
    setAllowEmptyPages(false);
    setPreviewEpoch((epoch) => epoch + 1);
    setInfoOpen(false);
    setTemplateMenuOpen(false);
    setBlockPreview(null);
    setStatus({ msg: '', type: '' });
  }, [selectedTemplateId]);

  const clearExportShading = () => {
    setBlockingKeys([]);
  };

  const handleVarChange = (key, val) => {
    setVariables((prev) => {
      const next = { ...prev, [key]: val };
      if (key === 'secFormal' && !val) next.secFormalDocs = false;
      if (key === 'secInformal' && !val) next.secInformalDocs = false;
      const blockKeys = templateBlockKeys(selectedTemplate);
      if (blockKeys.includes(key) && typeof val === 'boolean') {
        next.blockOrder = val
          ? promoteTickedBlock(prev.blockOrder, blockKeys, prev, key)
          : releaseTickedBlock(prev.blockOrder, blockKeys, prev, key);
      }
      return next;
    });
    clearExportShading();
    if (key === 'recipientName') setRecipientConfirm('');
    if (/Page$/i.test(String(key || ''))) {
      setPageConfirm(null);
      setAllowEmptyPages(false);
    }
    if (key === 'audience' && val !== 'attorneys') setOpeningOpen(true);
  };

  const checkRecipientFirstName = () => {
    const value = String(variables.recipientName || '').trim();
    const parts = value.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      setRecipientConfirm(parts[0]);
    } else {
      setRecipientConfirm('');
    }
  };

  const handleLineChange = (key, index, value) => {
    setVariables((prev) => {
      const next = [...(prev[key] || [''])];
      next[index] = value;
      return { ...prev, [key]: next };
    });
    clearExportShading();
  };

  const addLine = (key) => {
    setVariables((prev) => ({ ...prev, [key]: [...(prev[key] || ['']), ''] }));
    clearExportShading();
  };

  const addPresetLines = (key, values) => {
    setVariables((prev) => {
      const current = [...(prev[key] || [''])];
      const retained = current.filter((line) => String(line || '').trim());
      return { ...prev, [key]: [...retained, ...values] };
    });
    clearExportShading();
  };

  const removeLine = (key, index) => {
    setVariables((prev) => {
      const curr = [...(prev[key] || [''])];
      if (curr.length <= 1) return { ...prev, [key]: [''] };
      return { ...prev, [key]: curr.filter((_, i) => i !== index) };
    });
    clearExportShading();
  };

  const addDependant = (key, role) => {
    setVariables((prev) => ({ ...prev, [key]: [...(prev[key] || []), blankDependant(role)] }));
    clearExportShading();
  };

  const removeDependant = (key, index) => {
    setVariables((prev) => ({
      ...prev,
      [key]: (prev[key] || []).filter((_, i) => i !== index),
    }));
    clearExportShading();
  };

  const patchDependant = (key, index, patch) => {
    setVariables((prev) => {
      const people = [...(prev[key] || [])];
      people[index] = { ...people[index], ...patch };
      return { ...prev, [key]: people };
    });
    clearExportShading();
  };

  const compiledContent = useMemo(() => {
    const template = TEMPLATES.find(t => t.id === selectedTemplateId) || TEMPLATES[0];
    const compiled = typeof template.compile === 'function'
      ? template.compile(variables)
      : compilePlaceholderTemplate(template, variables);
    const parts = compiled.parts || String(compiled.bodyHtml || '')
      .split('<br/><br/>')
      .map((html, index) => ({ id: `part-${index}`, html }));
    return wrapCompiledEmail(compiled.subject, parts);
  }, [selectedTemplateId, variables]);

  const currentHtmlBody = () => serializeEmailPreview(previewRef.current, compiledContent.htmlBody);

  const setSplitWidth = (next, boundsWidth) => {
    const max = Math.max(280, (boundsWidth || next) - 320);
    const width = Math.round(Math.min(max, Math.max(280, next)));
    inputsWidthRef.current = width;
    setInputsWidth(width);
    try { localStorage.setItem(EMAIL_SPLIT_KEY, String(width)); } catch { /* private mode */ }
  };

  useEffect(() => {
    const root = document.getElementById('email-root');
    if (!root) return undefined;
    const fit = () => {
      if (window.matchMedia('(max-width: 860px)').matches) return;
      const width = root.getBoundingClientRect().width;
      if (width > 0) setSplitWidth(inputsWidthRef.current, width);
    };
    fit();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(root);
    return () => observer?.disconnect();
  }, []);

  const beginSplitDrag = (event) => {
    if (window.matchMedia('(max-width: 860px)').matches) return;
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const startWidth = inputsWidthRef.current;
    const root = handle.parentElement;
    const move = (ev) => {
      setSplitWidth(startWidth + (ev.clientX - startX), root.getBoundingClientRect().width);
    };
    const end = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  };

  const nudgeSplit = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const root = event.currentTarget.parentElement;
    const delta = event.key === 'ArrowRight' ? 24 : -24;
    setSplitWidth(inputsWidthRef.current + delta, root.getBoundingClientRect().width);
  };

  const logEmailUsage = (action) => {
    // Slim audit row → Email Log tab (same workbook as Feedback). No subject / body text.
    const caseName = (
      variables.claimantFullName ||
      variables.claimantName ||
      variables['Claimant Name'] ||
      ''
    ).trim() || '(no claimant)';
    const draftLabel = selectedTemplate.menuLabel || selectedTemplate.name || 'Email draft';
    const openingField = (selectedTemplate.fields || []).find((f) => f.key === 'opening');
    const openingOpt = openingField?.options?.find((o) => o.value === variables.opening);
    const blocks = (selectedTemplate.fields || [])
      .filter((f) => f.type === 'toggle' && variables?.[f.key] && fieldIsVisible(f, variables))
      .map((f) => f.label);
    const typeParts = [draftLabel];
    if (openingOpt?.label) typeParts.push(openingOpt.label);
    if (blocks.length) typeParts.push(blocks.join('; '));

    const payload = {
      action: 'LOG_EMAIL_USAGE',
      userName: getWorkspaceName() || 'Unknown User',
      caseName,
      emailType: typeParts.join(' — '),
      usageAction: action,
    };

    fetch(GAS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    }).catch((err) => console.warn('Email usage log failed', err));
  };

  const copyToClipboard = () => {
    const missing = collectGmailPushErrors(selectedTemplate, variables, { requireSubject: false });
    if (missing.keys.length) {
      setBlockingKeys(missing.keys);
      setStatus({
        msg: 'Complete the highlighted fields before copying.',
        type: 'error',
      });
      return;
    }
    setBlockingKeys([]);

    const htmlBody = currentHtmlBody();
    try {
      const blobHtml = new Blob([htmlBody], { type: "text/html" });
      const blobText = new Blob([htmlBody.replace(/<[^>]*>?/gm, '')], { type: "text/plain" });
      const data = [new ClipboardItem({ "text/plain": blobText, "text/html": blobHtml })];

      navigator.clipboard.write(data).then(() => {
        setStatus({ msg: 'Rich text copied! Paste directly into Gmail.', type: 'success' });
        logEmailUsage('Copy HTML');
        setTimeout(() => setStatus({ msg: '', type: '' }), 3000);
      });
    } catch (err) {
      navigator.clipboard.writeText(htmlBody.replace(/<br\/>/g, '\n').replace(/<[^>]*>?/gm, ''));
      setStatus({ msg: 'Plain text copied to clipboard.', type: 'success' });
      logEmailUsage('Copy plain text');
    }
  };

  const connectGmail = async ({ force = false } = {}) => {
    setStatus({
      msg: force ? 'Renewing Gmail access...' : 'Connecting Google account for Gmail drafts...',
      type: 'info',
    });
    try {
      await requestGmailAccessToken({ force });
      setGmailLinked(true);
      const hint = readGmailHint();
      gmailHintRef.current = hint;
      setGmailHint(hint);
      const lasting = hasLastingGmailAccess();
      showAppToast(lasting
        ? 'Gmail connected. This browser stays connected until you disconnect.'
        : 'Gmail connected. You can push drafts to this account.');
      setStatus({
        msg: lasting
          ? 'Gmail connected for the long term. You will not need to renew it on this browser unless you disconnect or remove access in your Google account.'
          : 'Gmail connected for about an hour. Click Renew Gmail when asked; Google usually reuses your approval without a new consent screen.',
        type: 'success',
      });
    } catch (err) {
      const again = err?.code === 'gmail/consent_required' || err?.code === 'gmail/lasting-failed';
      setStatus({ msg: describeGmailConnectError(err), type: again ? 'info' : 'error' });
    }
  };

  const disconnectGmail = () => {
    clearGmailToken();
    setGmailLinked(false);
    gmailHintRef.current = '';
    setGmailHint('');
    setStatus({ msg: 'Gmail disconnected.', type: 'info' });
  };

  const resetDraftFields = () => {
    const template = TEMPLATES.find((t) => t.id === selectedTemplateId) || TEMPLATES[0];
    setVariables(initialVariables(template));
    setSourceMode({});
    clearExportShading();
    setRecipientConfirm('');
    setPageConfirm(null);
    setAllowEmptyPages(false);
    setPreviewEpoch((epoch) => epoch + 1);
    setStatus({ msg: 'Draft fields cleared.', type: 'info' });
  };

  const pushDraftViaGmailApi = async () => {
    await createGmailDraft({
      subject: compiledContent.subject,
      htmlBody: currentHtmlBody(),
    });
    logEmailUsage('Push to Gmail');
    setStatus({
      msg: 'Draft created in your Gmail account. Open Gmail → Drafts to review and send.',
      type: 'success',
    });
  };

  const pushToGmail = async ({ skipPageConfirm = false } = {}) => {
    const missing = collectGmailPushErrors(selectedTemplate, variables);
    if (missing.keys.length) {
      setBlockingKeys(missing.keys);
      setPageConfirm(null);
      setStatus({
        msg: 'Complete the highlighted fields before Push to Gmail.',
        type: 'error',
      });
      return;
    }
    setBlockingKeys([]);

    const missingPages = collectMissingPageFields(selectedTemplate, variables);
    if (missingPages.length && !skipPageConfirm && !allowEmptyPages) {
      setPageConfirm(missingPages);
      setStatus({ msg: '', type: '' });
      return;
    }
    setPageConfirm(null);

    setIsPushing(true);
    try {
      // An active token pushes straight away. A missing token uses this same
      // click to connect, then creates the draft. Google still opens only
      // from this click, never when the tab loads.
      if (!isGmailConnected()) {
        setStatus({ msg: 'Connecting Google account, then creating the draft...', type: 'info' });
        await requestGmailAccessToken();
        const hint = readGmailHint();
        gmailHintRef.current = hint;
        setGmailHint(hint);
        setGmailLinked(isGmailConnected());
      }

      setStatus({ msg: 'Pushing draft to Gmail...', type: 'info' });
      await pushDraftViaGmailApi();
    } catch (err) {
      console.error(err);
      const expired = err?.code === 'gmail/session-expired' || /session expired/i.test(String(err?.message || ''));
      if (!isGmailConnected()) setGmailLinked(false);
      if (expired) {
        gmailHintRef.current = 'reconnect';
        setGmailHint('reconnect');
        setStatus({
          msg: 'Gmail session expired. Click Reconnect Gmail to connect only, or Push to Gmail again to connect and create the draft.',
          type: 'error',
        });
        return;
      }
      const msg = describeGmailConnectError(err);
      setStatus({
        msg: `Failed to create Gmail draft: ${msg}`,
        type: 'error',
      });
    } finally {
      setIsPushing(false);
    }
  };

  const allUniqueKeys = [...new Set([...parsedKeys.subject, ...parsedKeys.body])];
  const fieldLayout = selectedTemplate.fields ? templateBlocks(selectedTemplate.fields) : null;
  const orderedBlocks = fieldLayout
    ? normalizeBlockOrder(variables.blockOrder, fieldLayout.blocks.map((block) => block.id))
      .map((id) => fieldLayout.blocks.find((block) => block.id === id))
      .filter(Boolean)
    : [];
  const fixedRows = fieldLayout
    ? groupFieldRows(fieldLayout.fixed.filter((field) => fieldIsVisible(field, variables) && !field.embedded))
    : null;
  const fixedChunks = [];
  if (fixedRows) {
    let openingBuffer = [];
    const flushOpening = () => {
      if (!openingBuffer.length) return;
      fixedChunks.push({ kind: 'opening', rows: openingBuffer });
      openingBuffer = [];
    };
    fixedRows.forEach((row) => {
      if (row.every((field) => OPENING_GROUP_KEYS.has(field.key))) openingBuffer.push(row);
      else {
        flushOpening();
        fixedChunks.push({ kind: 'rows', rows: [row] });
      }
    });
    flushOpening();
  }
  const openingField = selectedTemplate.fields?.find((field) => field.key === 'audience');
  const openingChoice = openingField?.options?.find((option) => option.value === (variables.audience || openingField.default));
  const draftField = selectedTemplate.fields?.find((field) => field.key === 'draftStage');
  const draftChoice = draftField && fieldIsVisible(draftField, variables)
    ? draftField.options?.find((option) => option.value === (variables.draftStage || draftField.default))?.label
    : '';
  const openingSummary = [openingChoice?.label, draftChoice, resolvedCaseType(variables) || 'RAF'].filter(Boolean).join(' · ');
  const remainingCount = countRemainingDraftRequirements(selectedTemplate, variables);
  const pageConfirmKeys = new Set((pageConfirm || []).map((item) => item.key));

  const inputClassFor = (fieldKey) => (blockingKeys.includes(fieldKey) ? INPUT_BLOCKING_CLASS : INPUT_CLASS);
  const chromeClassFor = (...keys) => (
    keys.some((key) => blockingKeys.includes(key)) ? CHROME_BLOCKING_CLASS : CHROME_CLASS
  );

  const renderPageSlot = (pageField) => {
    if (!pageField) return null;
    const soft = pageConfirmKeys.has(pageField.key);
    return (
      <>
        <div className={`w-px self-stretch shrink-0 ${soft ? 'bg-amber-300 dark:bg-amber-600' : 'bg-slate-200 dark:bg-slate-600'}`} aria-hidden="true" />
        <input
          type="text"
          value={variables[pageField.key] || ''}
          onChange={(e) => handleVarChange(pageField.key, e.target.value)}
          placeholder={pageField.placeholder || 'Pg'}
          aria-label={pageField.label}
          className={`${CHROME_INNER} w-[3.25rem] shrink-0 px-2 py-3 text-center ${soft ? 'bg-amber-50/80 dark:bg-amber-950/40' : ''}`}
        />
      </>
    );
  };

  const renderClaimantChrome = (titleField, nameField) => {
    const nameValue = variables[nameField.key] || '';
    return (
      <div className="flex items-stretch gap-2 min-w-0">
        <select
          value={variables[titleField.key] || ''}
          onChange={(e) => handleVarChange(titleField.key, e.target.value)}
          aria-label={titleField.label}
          className={`${inputClassFor(titleField.key)} shrink-0 w-[5.5rem] appearance-none cursor-pointer font-medium`}
        >
          {(titleField.options || []).map((opt) => (
            <option key={`${titleField.key}-${opt.value || 'empty'}`} value={opt.value} className={NATIVE_OPTION_CLASS}>{opt.label}</option>
          ))}
        </select>
        <input
          type="text"
          value={nameValue}
          onChange={(e) => handleVarChange(nameField.key, e.target.value)}
          placeholder={nameField.placeholder || 'Enter claimant name...'}
          aria-label={nameField.label}
          className={`${inputClassFor(nameField.key)} min-w-0 flex-1`}
        />
      </div>
    );
  };

  const finishBlockDrag = () => {
    const { from, over, after } = dragRef.current;
    dragRef.current = { from: '', over: '', after: false };
    setDragOverId('');
    setDragAfter(false);
    setDragGhost(null);
    document.body.style.cursor = '';
    if (!from || !over || from === over) return;
    const blockKeys = templateBlockKeys(selectedTemplate);
    setVariables((prev) => ({
      ...prev,
      blockOrder: moveBlockBefore(prev.blockOrder, blockKeys, from, over, after),
    }));
  };

  const startBlockDrag = (event, blockId, label) => {
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    const card = event.currentTarget.closest('[data-block-id]');
    const rect = card?.getBoundingClientRect();
    const offsetY = rect ? event.clientY - rect.top : 16;
    const laneAtStart = blocksLaneRect();
    dragRef.current = { from: blockId, over: blockId, after: false, offsetY };
    setDragOverId(blockId);
    setDragAfter(false);
    setDragGhost({
      id: blockId,
      label,
      x: laneAtStart ? laneAtStart.left : (rect ? rect.left : event.clientX),
      y: rect ? rect.top : event.clientY - offsetY,
      width: laneAtStart ? laneAtStart.width : (rect ? rect.width : 280),
    });
    document.body.style.cursor = 'grabbing';
    const scroller = event.currentTarget.closest('.overflow-y-auto');
    const move = (ev) => {
      const lane = blocksLaneRect();
      if (!lane || !pointerInLane(ev.clientX, ev.clientY, lane)) return;
      const ghost = ghostElRef.current;
      if (ghost) {
        const height = ghost.offsetHeight || 44;
        let top = ev.clientY - offsetY;
        const minTop = lane.top;
        const maxTop = Math.max(minTop, lane.bottom - height);
        if (top < minTop) top = minTop;
        if (top > maxTop) top = maxTop;
        ghost.style.left = `${lane.left}px`;
        ghost.style.width = `${lane.width}px`;
        ghost.style.top = `${top}px`;
      }
      if (scroller) {
        const bounds = scroller.getBoundingClientRect();
        if (ev.clientY < bounds.top + 36) scroller.scrollTop -= 16;
        else if (ev.clientY > bounds.bottom - 36) scroller.scrollTop += 16;
      }
      const drop = blockDropAt(ev.clientY, blockId);
      if (drop.over !== dragRef.current.over || drop.after !== dragRef.current.after) {
        dragRef.current.over = drop.over;
        dragRef.current.after = drop.after;
        setDragOverId(drop.over);
        setDragAfter(drop.after);
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      finishBlockDrag();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const openBlockPreview = (field) => {
    const html = previewBlockHtml(selectedTemplate, field.key, variables);
    setBlockPreview({
      title: field.label,
      html: html || '<p>This block has no preview text yet.</p>',
    });
  };

  const renderStructuredField = (field) => {
    if (field.type === 'caseType') {
      const value = variables.caseType || 'RAF';
      const custom = value === CASE_TYPE_CUSTOM;
      return (
        <div className="space-y-2">
          <select
            value={value}
            onChange={(e) => handleVarChange('caseType', e.target.value)}
            aria-label="Case type"
            className={`${inputClassFor('caseType')} appearance-none cursor-pointer`}
          >
            <option value={CASE_TYPE_CUSTOM} className={NATIVE_OPTION_CLASS}>Enter a new case type…</option>
            {CASE_TYPE_OPTIONS.map((option) => (
              <option key={option} value={option} className={NATIVE_OPTION_CLASS}>{option}</option>
            ))}
          </select>
          {custom ? (
            <input
              type="text"
              value={variables.caseTypeCustom || ''}
              onChange={(e) => handleVarChange('caseTypeCustom', e.target.value)}
              placeholder="Type the case type"
              aria-label="New case type"
              className={inputClassFor('caseType')}
            />
          ) : null}
        </div>
      );
    }
    if (field.type === 'dependants') {
      const people = Array.isArray(variables[field.key]) ? variables[field.key] : [];
      const requests = dependantRequests(field.role);
      const max = field.max || requests.length;
      const adult = field.role !== 'child';
      const blocked = blockingKeys.includes(field.key);
      return (
        <div className="space-y-2">
          {people.map((person, idx) => (
            <div key={`${field.key}-${idx}`} className={`rounded-xl border p-3 space-y-2 ${blocked && dependantIncomplete(field.role, person) ? 'border-rose-300/80 dark:border-rose-400/50' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{adult ? `Adult ${idx + 1}` : `Child ${idx + 1}`}</span>
                <button
                  type="button"
                  onClick={() => removeDependant(field.key, idx)}
                  className="text-[10px] font-bold text-rose-500 hover:underline"
                >
                  Remove
                </button>
              </div>
              <div className="flex items-stretch gap-2">
                {adult ? (
                  <select
                    value={person.title || 'Mr/Ms'}
                    onChange={(e) => patchDependant(field.key, idx, { title: e.target.value })}
                    aria-label={`${adult ? 'Adult' : 'Child'} ${idx + 1} title`}
                    className={`${INPUT_CLASS} shrink-0 w-[5.5rem] appearance-none cursor-pointer`}
                  >
                    {['Mr/Ms', 'Mr', 'Ms', 'Mrs'].map((title) => (
                      <option key={title} value={title} className={NATIVE_OPTION_CLASS}>{title}</option>
                    ))}
                  </select>
                ) : null}
                <input
                  type="text"
                  value={person.name || ''}
                  onChange={(e) => patchDependant(field.key, idx, { name: e.target.value })}
                  placeholder={adult ? 'e.g. ED Masombuka' : 'e.g. A Melaeli'}
                  aria-label={`${adult ? 'Adult' : 'Child'} ${idx + 1} name`}
                  className={`${INPUT_CLASS} min-w-0 flex-1`}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {requests.map((item) => (
                  <label key={item.key} className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${person[item.key] ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-100' : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300'}`}>
                    <input
                      type="checkbox"
                      checked={Boolean(person[item.key])}
                      onChange={(e) => patchDependant(field.key, idx, { [item.key]: e.target.checked })}
                      className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>
          ))}
          {people.length < max ? (
            <button
              type="button"
              onClick={() => addDependant(field.key, field.role)}
              className="flex items-center justify-center gap-2 w-full text-xs font-bold px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 transition-all"
            >
              <Plus className="w-4 h-4" /> Add {adult ? 'adult' : 'child'}
            </button>
          ) : null}
        </div>
      );
    }

    if (field.type === 'toggle') {
      const on = Boolean(variables[field.key]);
      const blocked = blockingKeys.includes(field.key);
      const toggle = (
        <label className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ${blocked ? 'border-rose-300/80 dark:border-rose-400/50' : on ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40'}`}>
          <input
            type="checkbox"
            checked={on}
            onChange={(e) => handleVarChange(field.key, e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-amber-500 focus:ring-amber-500"
          />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{field.label}</span>
            {infoOpen && field.guidance ? (
              <span className="block text-[11px] leading-snug text-slate-500 dark:text-slate-400 mt-0.5">{field.guidance}</span>
            ) : null}
          </span>
        </label>
      );
      return toggle;
    }

    if (field.type === 'select') {
      const options = field.options || [];
      const hasEmptyOption = options.some((opt) => opt.value === '');
      const selectEl = (
        <select
          value={variables[field.key] || ''}
          onChange={(e) => handleVarChange(field.key, e.target.value)}
          className={`${inputClassFor(field.key)} appearance-none cursor-pointer`}
        >
          {!hasEmptyOption && field.default == null ? <option value="" className={NATIVE_OPTION_CLASS}>Select {field.label.toLowerCase()}</option> : null}
          {options.map((opt) => (
            <option key={`${field.key}-${opt.value || 'empty'}`} value={opt.value} className={NATIVE_OPTION_CLASS}>{opt.label}</option>
          ))}
        </select>
      );
      return selectEl;
    }

    if (field.type === 'source') {
      const value = variables[field.key] || '';
      const options = field.options || [];
      const known = options.includes(value);
      const isOther = sourceMode[field.key] === 'other' || (value && !known);
      const pageField = field.pageKey
        ? selectedTemplate.fields?.find((item) => item.key === field.pageKey)
        : null;
      const pageVisible = Boolean(pageField && fieldIsVisible(pageField, variables));
      const pageSoft = pageVisible && pageConfirmKeys.has(pageField.key);
      const sourceChrome = `${blockingKeys.includes(field.key)
        ? CHROME_BLOCKING_CLASS
        : pageSoft
          ? 'flex items-stretch rounded-xl border border-amber-300/80 dark:border-amber-500/50 bg-white dark:bg-slate-800 overflow-hidden focus-within:border-amber-500 dark:[color-scheme:dark] transition-all'
          : CHROME_CLASS} min-w-0 w-full`;

      if (isOther) {
        return (
          <div className={sourceChrome}>
            <button
              type="button"
              title="Choose a built-in document type"
              onClick={() => {
                setSourceMode((prev) => ({ ...prev, [field.key]: 'list' }));
                handleVarChange(field.key, '');
              }}
              className={`${CHROME_INNER} shrink-0 px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer`}
            >
              Other
            </button>
            <div className="w-px self-stretch bg-slate-200 dark:bg-slate-600 shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={known ? '' : value}
              onChange={(e) => handleVarChange(field.key, e.target.value)}
              placeholder="Type the document name"
              className={`${CHROME_INNER} min-w-0 w-0 basis-0 flex-1 px-3 py-3`}
            />
            {pageVisible ? renderPageSlot(pageField) : null}
          </div>
        );
      }

      return (
        <div className={sourceChrome}>
          <select
            value={value}
            onChange={(e) => {
              const next = e.target.value;
              if (next === '__other__') {
                setSourceMode((prev) => ({ ...prev, [field.key]: 'other' }));
                handleVarChange(field.key, '');
              } else {
                setSourceMode((prev) => ({ ...prev, [field.key]: 'list' }));
                handleVarChange(field.key, next);
              }
            }}
            className={`${CHROME_INNER} min-w-0 w-0 basis-0 flex-1 px-2 py-3 appearance-none cursor-pointer`}
            style={{ width: 0, minWidth: 0, flex: '1 1 0%' }}
          >
            {!value ? <option value="" className={NATIVE_OPTION_CLASS}>Select a document</option> : null}
            {options.map((opt) => (
              <option key={`${field.key}-${opt}`} value={opt} className={NATIVE_OPTION_CLASS}>{opt}</option>
            ))}
            <option value="__other__" className={NATIVE_OPTION_CLASS}>Other…</option>
          </select>
          {pageVisible ? renderPageSlot(pageField) : null}
        </div>
      );
    }

    if (field.type === 'lines') {
      const lines = Array.isArray(variables[field.key]) ? variables[field.key] : [''];
      return (
        <div className="space-y-2">
          {field.presets?.length ? (
            <div className="rounded-xl border border-amber-200/80 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/20 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Quick add</span>
                <button
                  type="button"
                  onClick={() => addPresetLines(field.key, field.presets.map((preset) => preset.value))}
                  className="text-[10px] font-bold text-amber-700 dark:text-amber-300 hover:underline"
                >
                  + Common set
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {field.presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => addPresetLines(field.key, [preset.value])}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold border border-amber-200 dark:border-amber-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-all"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {lines.map((line, idx) => (
            <div key={`${field.key}-${idx}`} className="flex items-center gap-2">
              <input
                type="text"
                value={line}
                onChange={(e) => handleLineChange(field.key, idx, e.target.value)}
                placeholder={field.placeholder || `Enter ${field.label}...`}
                className={inputClassFor(field.key)}
              />
              <button
                type="button"
                onClick={() => removeLine(field.key, idx)}
                className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all shrink-0"
                title="Remove line"
              >
                <Minus size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addLine(field.key)}
            className="flex items-center justify-center gap-2 w-full text-xs font-bold px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 transition-all"
          >
            <Plus className="w-4 h-4" /> Add custom line
          </button>
        </div>
      );
    }

    if (field.type === 'textarea') {
      return (
        <textarea
          value={variables[field.key] || ''}
          onChange={(e) => handleVarChange(field.key, e.target.value)}
          placeholder={field.placeholder || `Enter ${field.label}...`}
          rows={3}
          className={`${inputClassFor(field.key)} resize-y`}
        />
      );
    }

    return (
      <div className="space-y-2">
        <input
          type="text"
          value={variables[field.key] || ''}
          onChange={(e) => handleVarChange(field.key, e.target.value)}
          onBlur={field.key === 'recipientName' ? checkRecipientFirstName : undefined}
          placeholder={field.key === 'subject'
            ? draftSubject(selectedTemplate.name, masterClaimantLabel(variables))
            : (field.placeholder || `Enter ${field.label}...`)}
          className={pageConfirmKeys.has(field.key) ? INPUT_PAGE_CLASS : inputClassFor(field.key)}
        />
        {field.key === 'recipientName' && recipientConfirm ? (
          <div className="rounded-xl border border-amber-300/80 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-[11px] text-slate-700 dark:text-slate-200 space-y-2">
            <p>Recipient should be a first name only. Use <strong>{recipientConfirm}</strong>?</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  handleVarChange('recipientName', recipientConfirm);
                  setRecipientConfirm('');
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-slate-900"
              >
                Use {recipientConfirm}
              </button>
              <button
                type="button"
                onClick={() => setRecipientConfirm('')}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-600"
              >
                Keep as typed
              </button>
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  const rowLayoutClass = (row) => {
    if (row.length <= 1) return '';
    if (row.some((field) => field.edge)) return 'flex items-end gap-2';
    if (row.some((field) => field.compact)) return 'flex flex-wrap items-end gap-2';
    return 'grid grid-cols-2 gap-2';
  };

  const fieldCellClass = (field, row) => {
    const nested = row.length === 1 && field.nested ? 'pl-3 border-l-2 border-amber-200 dark:border-amber-800' : '';
    if (field.edge) return `min-w-0 w-[6.5rem] shrink-0 ${nested}`;
    if (field.compact) return `min-w-0 w-[4.75rem] shrink-0 ${nested}`;
    if (row.some((item) => item.edge || item.compact)) return `min-w-0 flex-1 basis-[8rem] ${nested}`;
    return `min-w-0 ${nested}`;
  };

  const renderRows = (rows) => rows.map((row) => {
    const titleField = row.find((field) => field.key === 'claimantTitle');
    const nameField = row.find((field) => field.key === 'claimantName');
    if (titleField && nameField) {
      return (
        <div key="claimant-chrome" className="min-w-0 space-y-1">
          <div className="flex items-end gap-2">
            <div className="w-[5.5rem] shrink-0">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Title</label>
            </div>
            <div className="min-w-0 flex-1">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Claimant name</label>
            </div>
          </div>
          {renderClaimantChrome(titleField, nameField)}
        </div>
      );
    }
    return (
      <div key={row.map((field) => field.key).join('-')} className={rowLayoutClass(row)}>
        {row.map((field) => (
          <div key={field.key} className={fieldCellClass(field, row)}>
            {field.type === 'toggle' || field.accordion ? null : (
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">{field.label}</label>
            )}
            {infoOpen && field.type !== 'toggle' && !field.accordion && field.guidance ? (
              <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400 mb-1">{field.guidance}</p>
            ) : null}
            {renderStructuredField(field)}
          </div>
        ))}
      </div>
    );
  });

  const renderBlock = (block) => {
    const header = block.fields[0];
    const rest = block.fields.slice(1).filter((field) => fieldIsVisible(field, variables) && !field.embedded);
    const lifted = dragGhost?.id === block.id;
    const showBefore = dragGhost && dragGhost.id !== block.id && dragOverId === block.id && !dragAfter;
    const showAfter = dragGhost && dragGhost.id !== block.id && dragOverId === block.id && dragAfter;
    return (
      <div
        key={block.id}
        data-block-id={block.id}
        className={`rounded-xl ${lifted ? 'opacity-40' : ''}`}
      >
        {showBefore ? <div className="h-1.5 mb-2 rounded-full bg-amber-400 shadow-[0_0_0_1px_rgba(245,158,11,0.35)]" aria-hidden="true" /> : null}
        <div className="flex items-start gap-1.5">
          <button
            type="button"
            aria-label={`Drag ${header.label}`}
            title="Drag to move this block"
            onPointerDown={(event) => startBlockDrag(event, block.id, header.label)}
            className="mt-1.5 shrink-0 w-7 self-stretch flex items-center justify-center rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-700/60 cursor-grab active:cursor-grabbing touch-none"
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <div className="min-w-0 flex-1">
            {header.type === 'toggle' ? renderStructuredField(header) : (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 px-3 py-2.5">
                <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{header.label}</span>
                {infoOpen && header.guidance ? (
                  <span className="block text-[11px] leading-snug text-slate-500 dark:text-slate-400 mt-0.5">{header.guidance}</span>
                ) : null}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label={`Preview ${header.label}`}
            title={`Preview ${header.label}`}
            onClick={() => openBlockPreview(header)}
            className="mt-1.5 shrink-0 p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
        {header.type === 'dependants' ? (
          <div className="mt-2 pl-7">{renderStructuredField(header)}</div>
        ) : null}
        {rest.length ? (
          <div className="mt-2 pl-7 space-y-3">{renderRows(groupFieldRows(rest))}</div>
        ) : null}
        {showAfter ? <div className="h-1.5 mt-2 rounded-full bg-amber-400 shadow-[0_0_0_1px_rgba(245,158,11,0.35)]" aria-hidden="true" /> : null}
      </div>
    );
  };

  return (
    <div className="email-split relative h-full flex overflow-hidden bg-slate-50 dark:bg-slate-900/50">
      {/* COLUMN 1: TEMPLATE & VARIABLES */}
      <div className="email-inputs shrink-0 flex flex-col bg-white dark:bg-slate-800 z-10" style={{ width: inputsWidth }}>
        <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-1 text-slate-800 dark:text-slate-100">
            <Mail className="text-amber-500 w-5 h-5" /> Communications
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Dynamic email routing and dispatch</p>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scroll">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-slate-500 dark:text-slate-400">
              1. Select Template
            </label>
            <div className="relative" ref={templateMenuRef}>
               <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                 <FileText size={16} />
               </span>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={templateMenuOpen}
                onClick={() => setTemplateMenuOpen((open) => !open)}
                className="w-full pl-9 pr-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-medium text-left text-slate-900 dark:text-white transition-all cursor-pointer"
              >
                {selectedTemplate.menuLabel || selectedTemplate.name}
              </button>
              {templateMenuOpen ? (
                <div role="listbox" className="absolute z-30 mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 shadow-lg py-1 max-h-80 overflow-y-auto">
                  {TEMPLATES.filter((item) => !item.legacy).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={item.id === selectedTemplateId}
                      onClick={() => {
                        setSelectedTemplateId(item.id);
                        setTemplateMenuOpen(false);
                      }}
                      className={`block w-full text-left px-3 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-amber-50 dark:hover:bg-slate-700 ${item.id === selectedTemplateId ? 'bg-amber-50/80 dark:bg-slate-700/70' : ''}`}
                    >
                      {item.menuLabel || item.name}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setInfoOpen((open) => !open)}
                aria-expanded={infoOpen}
                aria-pressed={infoOpen}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${infoOpen ? 'text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40' : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >
                <Info className="w-3.5 h-3.5" /> More info
              </button>
              {infoOpen && selectedTemplate.intro ? (
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{selectedTemplate.intro}</p>
              ) : null}
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-900/50">
            <div className="flex items-center justify-between gap-2 mb-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2. Template Variables
              </label>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={resetDraftFields}
                  title="Clear all fields for this draft"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-all"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
                <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold px-2 py-1 rounded-full border border-amber-500/20">
                  {remainingCount} REMAINING
                </span>
              </div>
            </div>

            {fieldLayout ? (
              <div className="space-y-4">
                {fixedChunks.map((chunk, index) => (
                  chunk.kind === 'opening' ? (
                    <div key="opening-case-type" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
                      <button
                        type="button"
                        onClick={() => setOpeningOpen((open) => !open)}
                        aria-expanded={openingOpen}
                        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">Opening & Case type</span>
                          {openingOpen ? null : (
                            <span className="block text-[11px] leading-snug text-slate-500 dark:text-slate-400 mt-0.5">{openingSummary}</span>
                          )}
                        </span>
                        <ChevronDown className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${openingOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {openingOpen ? (
                        <div className="px-3 pb-3 pt-3 space-y-3 border-t border-slate-100 dark:border-slate-700">
                          {renderRows(chunk.rows)}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <React.Fragment key={`fixed-${index}`}>{renderRows(chunk.rows)}</React.Fragment>
                  )
                ))}
                <div data-block-column="1" className="space-y-4">
                  {orderedBlocks.map((block) => renderBlock(block))}
                </div>
                {pageConfirm?.length ? (
                  <div className="rounded-xl border border-amber-300/80 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-[11px] text-slate-700 dark:text-slate-200 space-y-2">
                    <p>
                      Page numbers are empty
                      {pageConfirm.length === 1
                        ? ` (${pageConfirm[0].label})`
                        : ` (${pageConfirm.map((item) => item.label).join('; ')})`}
                      . Push without them?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAllowEmptyPages(true);
                          setPageConfirm(null);
                          pushToGmail({ skipPageConfirm: true });
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-slate-900"
                      >
                        Push without page numbers
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPageConfirm(null);
                          setStatus({ msg: '', type: '' });
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-600"
                      >
                        I&apos;ll add them
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : allUniqueKeys.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">No dynamic variables detected.</p>
            ) : (
              <div className="space-y-4">
                {allUniqueKeys.map(key => (
                  <div key={key}>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">{key}</label>
                    {key.toLowerCase().includes('list') || key.toLowerCase().includes('details') ? (
                      <textarea 
                        value={variables[key] || ''}
                        onChange={(e) => handleVarChange(key, e.target.value)}
                        placeholder={`Enter ${key}...`}
                        rows="4"
                        className={`${INPUT_CLASS} resize-none`}
                      />
                    ) : (
                      <input 
                        type="text" 
                        value={variables[key] || ''}
                        onChange={(e) => handleVarChange(key, e.target.value)}
                        placeholder={`Enter ${key}...`}
                        className={INPUT_CLASS}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        className="email-split-handle"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize the form and the preview"
        aria-valuemin={280}
        aria-valuenow={Math.round(inputsWidth)}
        tabIndex={0}
        onPointerDown={beginSplitDrag}
        onKeyDown={nudgeSplit}
      />

      {/* COLUMN 2: LIVE PREVIEW & EXPORT */}
      <div className="workspace-pane flex-1 min-w-0 flex flex-col relative bg-slate-200/60 dark:bg-[#0f172a]">
        <div className="workspace-toolbar shrink-0 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md z-10">
          <div className="workspace-status flex items-center gap-2 min-w-0">
            <RefreshCw className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400">HTML Compiled</span>
          </div>
          <div className="workspace-actions flex gap-3">
            {gmailLinked && gmailHint === 'expires-soon' ? (
              <button
                type="button"
                onClick={() => connectGmail({ force: true })}
                title="Opens Google only after this click, to replace the access token before it lapses."
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold border border-amber-300 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-all active:scale-95"
              >
                <Mail className="w-4 h-4" /> Renew Gmail
              </button>
            ) : null}
            {gmailLinked ? (
              <button
                type="button"
                onClick={disconnectGmail}
                className="px-2 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                title="Disconnect Gmail so a different account can be used"
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={() => connectGmail()}
                title="Connects Gmail without creating a draft. Google opens only after this click."
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-95"
              >
                <Mail className="w-4 h-4" /> {hasPriorGmailGrant() ? 'Reconnect Gmail' : 'Connect Gmail'}
              </button>
            )}
            <button 
              onClick={copyToClipboard} 
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-95"
            >
              <Copy className="w-4 h-4" /> Copy HTML
            </button>
            <button 
              onClick={() => pushToGmail()} 
              disabled={isPushing}
              title={gmailLinked ? 'Create a Gmail draft' : 'Creates a Gmail draft. Use Connect Gmail if you only want to connect.'}
              className="workspace-action-primary flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-sm font-bold transition-all active:scale-95 disabled:cursor-not-allowed disabled:active:scale-100 disabled:opacity-50 bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20"
            >
              {isPushing ? <RefreshCw className="w-4 h-4 shrink-0 animate-spin" /> : <Send className="w-4 h-4 shrink-0" />}
              <span>Push to Gmail</span>
            </button>
          </div>
        </div>

        {gmailHint === 'expires-soon' ? (
          <div className="px-6 py-2 text-[11px] font-semibold bg-amber-50 text-amber-900 border-b border-amber-200 dark:bg-amber-950/40 dark:text-amber-100 dark:border-amber-800">
            Gmail access expires soon. Click Renew Gmail to keep drafts working. Google opens only after you click.
          </div>
        ) : null}
        {gmailHint === 'reconnect' ? (
          <div className="px-6 py-2 text-[11px] font-semibold bg-amber-50 text-amber-900 border-b border-amber-200 dark:bg-amber-950/40 dark:text-amber-100 dark:border-amber-800">
            Gmail needs a new connection. Click Reconnect Gmail to connect without creating a draft. Google opens only after you click.
          </div>
        ) : null}

        {status.msg && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 max-w-[min(90%,42rem)] px-4">
            <div className={`px-6 py-3 rounded-2xl shadow-2xl flex items-start gap-2 text-sm font-bold border ${
              status.type === 'success' ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-100 border-emerald-200 dark:border-emerald-800' :
              status.type === 'error' ? 'bg-rose-100 dark:bg-rose-900 text-rose-800 dark:text-rose-100 border-rose-200 dark:border-rose-800' :
              'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-100 border-blue-200 dark:border-blue-800'
            }`}>
              <span className="shrink-0 mt-0.5">
                {status.type === 'success' ? <CheckCircle2 size={18} /> : status.type === 'error' ? <AlertCircle size={18} /> : <RefreshCw size={18} className="animate-spin" />}
              </span>
              <span className="leading-snug">{status.msg}</span>
            </div>
          </div>
        )}

        <div className="workspace-preview flex-1 overflow-y-auto p-8 custom-scroll flex justify-center">
          <div className="w-full bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden flex flex-col self-start" style={{ colorScheme: 'light' }}>
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-4 mb-3">
                <span className="text-slate-400 font-medium text-sm w-16">To</span>
                <div className="flex-1 border-b border-slate-200 pb-1">
                  <span className="text-sm text-slate-700 italic">Recipient selected in Gmail...</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-slate-400 font-medium text-sm w-16">Subject</span>
                <div className="flex-1 min-w-0 font-semibold text-slate-800 text-lg border-b border-slate-200 pb-1 break-words">
                  {compiledContent.subject}
                </div>
              </div>
            </div>

            <EditablePreview blocks={compiledContent.blocks} epoch={previewEpoch} previewRef={previewRef} />
          </div>
        </div>
      </div>
      {dragGhost ? (
        <div
          ref={ghostElRef}
          data-drag-ghost="1"
          className="fixed z-[70] pointer-events-none rounded-xl border border-amber-400/90 bg-white dark:bg-slate-800 shadow-2xl px-3 py-2.5 flex items-center gap-2"
          style={{ left: dragGhost.x, top: dragGhost.y, width: dragGhost.width }}
        >
          <GripVertical className="w-4 h-4 shrink-0 text-slate-400" />
          <span className="min-w-0 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{dragGhost.label}</span>
        </div>
      ) : null}
      {blockPreview ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          onClick={() => setBlockPreview(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            data-block-preview="1"
            aria-label={blockPreview.title}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            style={{ colorScheme: 'light' }}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-slate-100 bg-slate-50">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Block preview</p>
                <h3 className="text-sm font-bold text-slate-800">{blockPreview.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setBlockPreview(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className="px-5 py-4 text-sm text-black leading-relaxed"
              style={{ fontFamily: 'Verdana, Geneva, sans-serif', fontSize: '13px', lineHeight: 1.45 }}
              dangerouslySetInnerHTML={{ __html: blockPreview.html }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

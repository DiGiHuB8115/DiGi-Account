// =========================================================
// DiGi HuB - Accounts, Stock, Partners & Contacts (Code.gs)
// SAFE TWO-WAY MERGE SYNC (Zero Duplicates on Manual Sheet Edits)
// Auto Name-Based Barcode + Permanent ID Assignment
// Google Drive Auto Photo Upload + Multi-Device Sync
// =========================================================

const ADMIN_PASSWORD = "Aby@1225";
const DRIVE_FOLDER_NAME = "DiGiHuB_Stock_Photos";

const STOCK_HEADERS = [
  "id", "name", "barcode", "qty", "unit", "qtyPerUnit",
  "buyPriceMode", "mrp", "buy", "sell", "photoUrl",
  "gstEnabled", "gstRate", "partyName", "partyPhone",
  "invoiceNo", "stockDate"
];

// Generate consistent barcode from item name
function generateBarcodeFromName(name) {
  if (!name) return "";
  const clean = String(name).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  const prefix = clean.substring(0, 5) || "ITEM";
  const numSuffix = String(hash).padStart(5, "0").substring(0, 5);
  return prefix + numSuffix;
}

function getOrCreatePhotoFolder() {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  const folder = DriveApp.createFolder(DRIVE_FOLDER_NAME);
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return folder;
}

function getOrCreateSheet(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (headers && headers.length) {
      sh.appendRow(headers);
      sh.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    }
  }
  return sh;
}

function saveBase64ImageToDrive(fileName, dataUrl) {
  try {
    if (!dataUrl || typeof dataUrl !== "string") return "";
    if (dataUrl.startsWith("http")) return dataUrl;
    const parts = dataUrl.split(",");
    if (parts.length < 2) return "";
    const meta = parts[0];
    const base64 = parts[1];
    const mimeMatch = meta.match(/data:(.*?);base64/);
    const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const ext = mimeType.includes("png") ? "png" : "jpg";
    const safeName = String(fileName || "DiGiHuB_Photo").replace(/[^a-zA-Z0-9_-]/g, "_") + "_" + Date.now() + "." + ext;
    const blob = Utilities.newBlob(Utilities.base64Decode(base64), mimeType, safeName);
    const folder = getOrCreatePhotoFolder();
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return "https://drive.google.com/uc?export=view&id=" + file.getId();
  } catch (err) {
    return dataUrl;
  }
}

function readSheetAsJson(ss, sheetName) {
  const sh = ss.getSheetByName(sheetName);
  if (!sh) return [];
  const data = sh.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data[0];
  const rows = [];
  for (let i = 1; i < data.length; i++) {
    const obj = {};
    let hasVal = false;
    for (let j = 0; j < headers.length; j++) {
      const k = headers[j];
      let v = data[i][j];
      if (v instanceof Date) {
        v = Utilities.formatDate(v, "Asia/Kolkata", "dd/MM/yyyy");
      }
      if (v !== "" && v !== null && v !== undefined) hasVal = true;
      obj[k] = v;
    }
    if (hasVal) rows.push(obj);
  }
  return rows;
}

function writeJsonToSheet(ss, sheetName, headers, arr) {
  const sh = getOrCreateSheet(ss, sheetName, headers);
  sh.clearContents();
  sh.appendRow(headers);
  sh.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  if (!Array.isArray(arr) || !arr.length) return;
  const rows = arr.map(item => headers.map(h => {
    const val = item[h];
    if (typeof val === "object" && val !== null) return JSON.stringify(val);
    return val === undefined || val === null ? "" : val;
  }));
  sh.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

// Ensures manual rows added directly in Google Sheets get permanent IDs & Barcodes
// so they NEVER duplicate when the app syncs.
function ensureStockIdsAndBarcodes(ss) {
  const sh = ss.getSheetByName("Stocks");
  if (!sh) return [];
  const rows = readSheetAsJson(ss, "Stocks");
  let modified = false;
  const baseTs = Date.now();
  const normalized = rows.map((s, idx) => {
    let id = s.id;
    if (id === undefined || id === null || String(id).trim() === "" || isNaN(Number(id))) {
      id = baseTs + idx;
      modified = true;
    } else {
      id = Number(id);
    }
    let barcode = s.barcode;
    if (!barcode || String(barcode).trim() === "") {
      barcode = generateBarcodeFromName(s.name);
      if (barcode) modified = true;
    }
    return {
      ...s,
      id: id,
      barcode: barcode,
      qty: Number(s.qty) || 0,
      mrp: Number(s.mrp) || 0,
      buy: Number(s.buy) || 0,
      sell: Number(s.sell) || 0,
      gstEnabled: s.gstEnabled === true || s.gstEnabled === "true",
      gstRate: Number(s.gstRate) || 0,
      qtyPerUnit: Number(s.qtyPerUnit) || 1,
      unit: s.unit || "Piece",
      buyPriceMode: s.buyPriceMode || "UNIT"
    };
  });
  if (modified) {
    writeJsonToSheet(ss, "Stocks", STOCK_HEADERS, normalized);
  }
  return normalized;
}

// Safe merge for Stocks: deduplicates by id AND falls back to normalized name
function mergeStocksSafely(existingArr, incomingArr) {
  const byId = {};
  const byName = {};
  const order = [];

  const put = (item) => {
    if (!item || typeof item !== "object") return;
    const idKey = (item.id !== undefined && item.id !== null && String(item.id).trim() !== "")
      ? String(item.id)
      : "";
    const nameKey = item.name ? String(item.name).trim().toLowerCase() : "";

    let existingKey = null;
    if (idKey && byId.hasOwnProperty(idKey)) {
      existingKey = idKey;
    } else if (nameKey && byName.hasOwnProperty(nameKey)) {
      existingKey = byName[nameKey];
    }

    if (existingKey !== null) {
      const merged = Object.assign({}, byId[existingKey], item);
      if (!merged.id) merged.id = Number(existingKey) || Date.now();
      if (!merged.barcode || String(merged.barcode).trim() === "") {
        merged.barcode = generateBarcodeFromName(merged.name);
      }
      byId[existingKey] = merged;
      if (nameKey) byName[nameKey] = existingKey;
    } else {
      const newKey = idKey || nameKey || JSON.stringify(item);
      const copy = Object.assign({}, item);
      if (!copy.barcode || String(copy.barcode).trim() === "") {
        copy.barcode = generateBarcodeFromName(copy.name);
      }
      order.push(newKey);
      byId[newKey] = copy;
      if (nameKey) byName[nameKey] = newKey;
    }
  };

  if (Array.isArray(existingArr)) existingArr.forEach(put);
  if (Array.isArray(incomingArr)) incomingArr.forEach(put);
  return order.map(k => byId[k]);
}

// Safe merge: keeps existing sheet rows + adds/updates incoming rows by id (never wipes)
function mergeArraysById(existingArr, incomingArr) {
  const map = {};
  const order = [];
  const put = (item) => {
    if (!item || typeof item !== "object") return;
    const key = (item.id !== undefined && item.id !== null && item.id !== "")
      ? String(item.id)
      : (item.name ? String(item.name).toLowerCase() : JSON.stringify(item));
    if (!map.hasOwnProperty(key)) {
      order.push(key);
      map[key] = item;
    } else {
      const prevStatus = map[key] && map[key].status;
      map[key] = Object.assign({}, map[key], item);
      if (prevStatus === "PENDING" && (!item.status || String(item.status).trim() === "")) {
        map[key].status = "PENDING";
      }
    }
  };
  if (Array.isArray(existingArr)) existingArr.forEach(put);
  if (Array.isArray(incomingArr)) incomingArr.forEach(put);
  return order.map(k => map[k]);
}

function mergeCardsByName(existingArr, incomingArr) {
  const map = {};
  const order = [];
  const put = (c) => {
    if (!c || !c.name) return;
    const k = String(c.name).trim().toLowerCase();
    if (!map.hasOwnProperty(k)) order.push(k);
    map[k] = c;
  };
  if (Array.isArray(existingArr)) existingArr.forEach(put);
  if (Array.isArray(incomingArr)) incomingArr.forEach(put);
  return order.map(k => map[k]);
}

function saveConfigValue(ss, key, value) {
  const sh = getOrCreateSheet(ss, "Config", ["key", "value"]);
  const data = sh.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === key) {
      sh.getRange(i + 1, 2).setValue(value);
      return;
    }
  }
  sh.appendRow([key, value]);
}

function readConfigMap(ss) {
  const sh = ss.getSheetByName("Config");
  const map = {};
  if (!sh) return map;
  const data = sh.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0]) map[data[i][0]] = data[i][1];
  }
  return map;
}

function jsonResp(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const accounts = readSheetAsJson(ss, "Accounts");
    const stocks = ensureStockIdsAndBarcodes(ss);
    const users = readSheetAsJson(ss, "Users");
    const contacts = readSheetAsJson(ss, "Contacts");
    const partners = readSheetAsJson(ss, "Partners");
    const partnerTxns = readSheetAsJson(ss, "PartnerTxns");
    const cfg = readConfigMap(ss);

    let serviceCards = [];
    let expenseCards = [];
    let partnerServices = {};
    let bankAccounts = [];
    try { bankAccounts = JSON.parse(cfg.bankAccounts || "[]"); } catch (_) {}
    try { serviceCards = JSON.parse(cfg.serviceCards || "[]"); } catch (_) {}
    try { expenseCards = JSON.parse(cfg.expenseCards || "[]"); } catch (_) {}
    try { partnerServices = JSON.parse(cfg.partnerServices || "{}"); } catch (_) {}

    return jsonResp({
      status: "ok",
      accounts,
      stocks,
      users,
      contacts,
      partners,
      partnerTxns,
      serviceCards,
      expenseCards,
      partnerServices,
      bankAccounts,
      defaultBank: cfg.defaultBank || "",
      customLogoData: cfg.customLogoData || ""
    });
  } catch (err) {
    return jsonResp({ status: "error", message: err.toString() });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (body.action === "verifyPass") {
      return jsonResp({
        status: body.password === ADMIN_PASSWORD ? "success" : "error",
        message: body.password === ADMIN_PASSWORD ? "OK" : "Invalid password"
      });
    }

    if (body.action === "uploadStockPhoto") {
      const url = saveBase64ImageToDrive(body.fileName || "Stock", body.imageBase64);
      return jsonResp({ status: "success", photoUrl: url });
    }

    if (body.action === "uploadContactPhoto") {
      const url = saveBase64ImageToDrive("Contact_" + (body.fileName || "Logo"), body.imageBase64);
      return jsonResp({ status: "success", photoUrl: url });
    }

    // Two-way SAFE MERGE for every sheet
    const mergedAccounts = mergeArraysById(readSheetAsJson(ss, "Accounts"), body.accounts);
    if (Array.isArray(body.accounts)) {
      writeJsonToSheet(ss, "Accounts",
        ["id", "date", "type", "cat", "note", "mode", "amount", "profit", "status", "origAmount", "paidAmount", "fromPending"],
        mergedAccounts
      );
    }

    let mergedStocks = ensureStockIdsAndBarcodes(ss);
    if (Array.isArray(body.stocks)) {
      const cleanIncomingStocks = body.stocks.map(s => ({
        ...s,
        barcode: (s.barcode && String(s.barcode).trim() !== "") ? s.barcode : generateBarcodeFromName(s.name),
        photoUrl: (s.photoUrl && String(s.photoUrl).startsWith("data:image"))
          ? saveBase64ImageToDrive(s.name || "Stock", s.photoUrl)
          : (s.photoUrl || "")
      }));
      mergedStocks = mergeStocksSafely(mergedStocks, cleanIncomingStocks);
      writeJsonToSheet(ss, "Stocks", STOCK_HEADERS, mergedStocks);
    }

    let mergedContacts = readSheetAsJson(ss, "Contacts");
    if (Array.isArray(body.contacts)) {
      const cleanIncomingContacts = body.contacts.map(c => ({
        ...c,
        photoUrl: (c.photoUrl && String(c.photoUrl).startsWith("data:image"))
          ? saveBase64ImageToDrive("Contact_" + (c.name || "Party"), c.photoUrl)
          : (c.photoUrl || "")
      }));
      mergedContacts = mergeArraysById(mergedContacts, cleanIncomingContacts);
      writeJsonToSheet(ss, "Contacts",
        ["id", "type", "name", "phone", "email", "gstin", "address", "photoUrl"],
        mergedContacts
      );
    }

    const mergedUsers = mergeArraysById(readSheetAsJson(ss, "Users"), body.users);
    if (Array.isArray(body.users)) {
      writeJsonToSheet(ss, "Users", ["id", "name", "role"], mergedUsers);
    }

    const mergedPartners = mergeArraysById(readSheetAsJson(ss, "Partners"), body.partners);
    if (Array.isArray(body.partners)) {
      writeJsonToSheet(ss, "Partners", ["id", "name", "defaultDir"], mergedPartners);
    }

    const mergedPartnerTxns = mergeArraysById(readSheetAsJson(ss, "PartnerTxns"), body.partnerTxns);
    if (Array.isArray(body.partnerTxns)) {
      writeJsonToSheet(ss, "PartnerTxns",
        ["id", "date", "partnerId", "type", "custName", "custPhone", "workName", "desc", "amt", "charge", "partnerTotal", "profit", "mode", "status", "paidAmount"],
        mergedPartnerTxns
      );
    }

    const cfg = readConfigMap(ss);
    let existingSvc = [], existingExp = [], existingPS = {};
    try { existingSvc = JSON.parse(cfg.serviceCards || "[]"); } catch (_) {}
    try { existingExp = JSON.parse(cfg.expenseCards || "[]"); } catch (_) {}
    try { existingPS = JSON.parse(cfg.partnerServices || "{}"); } catch (_) {}

    const mergedSvc = Array.isArray(body.serviceCards) ? mergeCardsByName(existingSvc, body.serviceCards) : existingSvc;
    const mergedExp = Array.isArray(body.expenseCards) ? mergeCardsByName(existingExp, body.expenseCards) : existingExp;
    const mergedPS = (body.partnerServices && typeof body.partnerServices === "object")
      ? Object.assign({}, existingPS, body.partnerServices)
      : existingPS;

    if (Array.isArray(body.serviceCards)) saveConfigValue(ss, "serviceCards", JSON.stringify(mergedSvc));
    if (Array.isArray(body.expenseCards)) saveConfigValue(ss, "expenseCards", JSON.stringify(mergedExp));
    if (body.partnerServices && typeof body.partnerServices === "object") saveConfigValue(ss, "partnerServices", JSON.stringify(mergedPS));
    if (Array.isArray(body.bankAccounts)) saveConfigValue(ss, "bankAccounts", JSON.stringify(body.bankAccounts));
    if (typeof body.defaultBank === "string" && body.defaultBank) saveConfigValue(ss, "defaultBank", body.defaultBank);
    if (typeof body.customLogoData === "string" && body.customLogoData) saveConfigValue(ss, "customLogoData", body.customLogoData);

    return jsonResp({
      status: "success",
      message: "Merged & Synced",
      accounts: mergedAccounts,
      stocks: mergedStocks,
      users: mergedUsers,
      contacts: mergedContacts,
      partners: mergedPartners,
      partnerTxns: mergedPartnerTxns,
      serviceCards: mergedSvc,
      expenseCards: mergedExp
    });
  } catch (err) {
    return jsonResp({ status: "error", message: err.toString() });
  }
}

// --- EXPLICIT DELETE SYNC (v46) ---
function dhDeleteRowById(ss, sheetName, targetId) {
  const sh = ss.getSheetByName(sheetName);
  if (!sh) return false;
  const data = sh.getDataRange().getValues();
  if (data.length < 2) return false;
  const headers = data[0];
  const idCol = headers.indexOf("id");
  if (idCol === -1) return false;
  const targetStr = String(targetId);
  let removed = false;
  for (let i = data.length - 1; i >= 1; i--) {
    if (String(data[i][idCol]) === targetStr) {
      sh.deleteRow(i + 1);
      removed = true;
    }
  }
  return removed;
}

const _dhOrigDoPostV46 = doPost;
doPost = function(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (body.action === "deleteRecord") {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      if (body.password && body.password !== ADMIN_PASSWORD) {
        return jsonResp({ status: "error", message: "Invalid password" });
      }
      const map = {
        accounts: "Accounts",
        stocks: "Stocks",
        contacts: "Contacts",
        users: "Users",
        partners: "Partners",
        partnerTxns: "PartnerTxns"
      };
      const sheetName = map[String(body.entity || "")];
      const deleted = (sheetName && body.id !== undefined && body.id !== null && body.id !== "")
        ? dhDeleteRowById(ss, sheetName, body.id)
        : false;
      return jsonResp({ status: "success", deleted: deleted, entity: body.entity, id: body.id });
    }
  } catch (_) {}
  return _dhOrigDoPostV46(e);
};

// --- CARD DELETE SYNC & UNLOCKED SESSION SUPPORT (v51) ---
function dhDeleteCardFromConfig(ss, cardType, cardName) {
  const cfgKey = cardType === "Expense" ? "expenseCards" : "serviceCards";
  const delKey = cardType === "Expense" ? "deletedExpenseCards" : "deletedServiceCards";
  const cfg = readConfigMap(ss);
  let cards = [];
  let deletedList = [];
  try { cards = JSON.parse(cfg[cfgKey] || "[]"); } catch (_) {}
  try { deletedList = JSON.parse(cfg[delKey] || "[]"); } catch (_) {}
  const target = String(cardName || "").trim().toLowerCase();
  if (!target) return false;
  const filtered = cards.filter(c => String((c && c.name) || "").trim().toLowerCase() !== target);
  if (!deletedList.some(x => String(x).toLowerCase() === target)) {
    deletedList.push(cardName);
  }
  saveConfigValue(ss, cfgKey, JSON.stringify(filtered));
  saveConfigValue(ss, delKey, JSON.stringify(deletedList));
  return true;
}

const _dhPrevDoGetV51 = doGet;
doGet = function(e) {
  const resText = _dhPrevDoGetV51(e).getContent();
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const cfg = readConfigMap(ss);
    const obj = JSON.parse(resText);
    obj.deletedServiceCards = JSON.parse(cfg.deletedServiceCards || "[]");
    obj.deletedExpenseCards = JSON.parse(cfg.deletedExpenseCards || "[]");
    return jsonResp(obj);
  } catch (_) {
    return ContentService.createTextOutput(resText).setMimeType(ContentService.MimeType.JSON);
  }
};

const _dhPrevDoPostV51 = doPost;
doPost = function(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (body.action === "deleteRecord") {
      if (body.password && body.password !== ADMIN_PASSWORD) {
        return jsonResp({ status: "error", message: "Invalid password" });
      }
      if (body.entity === "serviceCards" || body.entity === "expenseCards") {
        const cType = body.entity === "expenseCards" ? "Expense" : "Income";
        const ok = dhDeleteCardFromConfig(ss, cType, body.name || body.id);
        return jsonResp({ status: "success", deleted: ok, entity: body.entity, name: body.name || body.id });
      }
    }
    if (Array.isArray(body.deletedServiceCards)) {
      saveConfigValue(ss, "deletedServiceCards", JSON.stringify(body.deletedServiceCards));
    }
    if (Array.isArray(body.deletedExpenseCards)) {
      saveConfigValue(ss, "deletedExpenseCards", JSON.stringify(body.deletedExpenseCards));
    }
  } catch (_) {}
  const respText = _dhPrevDoPostV51(e).getContent();
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const cfg = readConfigMap(ss);
    const obj = JSON.parse(respText);
    const delSvc = new Set((JSON.parse(cfg.deletedServiceCards || "[]")).map(x => String(x).toLowerCase()));
    const delExp = new Set((JSON.parse(cfg.deletedExpenseCards || "[]")).map(x => String(x).toLowerCase()));
    if (Array.isArray(obj.serviceCards)) {
      obj.serviceCards = obj.serviceCards.filter(c => !delSvc.has(String((c && c.name) || "").toLowerCase()));
      saveConfigValue(ss, "serviceCards", JSON.stringify(obj.serviceCards));
    }
    if (Array.isArray(obj.expenseCards)) {
      obj.expenseCards = obj.expenseCards.filter(c => !delExp.has(String((c && c.name) || "").toLowerCase()));
      saveConfigValue(ss, "expenseCards", JSON.stringify(obj.expenseCards));
    }
    return jsonResp(obj);
  } catch (_) {
    return ContentService.createTextOutput(respText).setMimeType(ContentService.MimeType.JSON);
  }
};

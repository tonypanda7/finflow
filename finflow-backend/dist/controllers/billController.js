"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBill = exports.updateBill = exports.payBill = exports.getCalendar = exports.getBills = exports.addBill = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = __importDefault(require("../services/prisma"));
const billService_1 = require("../services/billService");
const parseDateOnly = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
        return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day, 12);
    return date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
        ? date
        : null;
};
const addBill = async (req, res) => {
    try {
        const { name, amount, dueDate, frequency, description, reminderDays } = req.body;
        const parsedDate = parseDateOnly(dueDate);
        if (!name || !amount || !dueDate || !frequency) {
            return res.status(400).json({ message: 'Name, amount, dueDate and frequency are required' });
        }
        if (!Object.values(client_1.BillFrequency).includes(frequency)) {
            return res.status(400).json({ message: 'Invalid frequency' });
        }
        if (!Number.isInteger(amount) || amount <= 0) {
            return res.status(400).json({ message: 'Amount must be a positive integer in paise' });
        }
        if (!parsedDate) {
            return res.status(400).json({ message: 'Date not valid' });
        }
        const bill = await (0, billService_1.createBill)(req.userId, name, amount, parsedDate, frequency, description, reminderDays ?? 3);
        return res.status(201).json({ message: 'Bill created', bill });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.addBill = addBill;
const getBills = async (req, res) => {
    try {
        const bills = await (0, billService_1.getUserBills)(req.userId);
        return res.status(200).json({ bills });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.getBills = getBills;
const getCalendar = async (req, res) => {
    try {
        const year = parseInt(req.query.year) || new Date().getFullYear();
        const month = parseInt(req.query.month) || new Date().getMonth() + 1;
        const data = await (0, billService_1.getBillsForCalendar)(req.userId, year, month);
        return res.status(200).json({ data, year, month });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.getCalendar = getCalendar;
const payBill = async (req, res) => {
    try {
        const result = await (0, billService_1.markBillPaid)(req.params.id, req.userId);
        return res.status(200).json({ message: 'Bill marked as paid', nextDueDate: result.nextDueDate });
    }
    catch (err) {
        if (err.message === 'Bill not found')
            return res.status(404).json({ message: err.message });
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.payBill = payBill;
const updateBill = async (req, res) => {
    try {
        const existing = await prisma_1.default.bill.findFirst({ where: { id: req.params.id, userId: req.userId } });
        if (!existing)
            return res.status(404).json({ message: 'Bill not found' });
        const { name, amount, dueDate, frequency, description, reminderDays } = req.body;
        const updated = await prisma_1.default.bill.update({
            where: { id: req.params.id },
            data: {
                ...(name && { name }),
                ...(amount && { amount }),
                ...(dueDate && { dueDate: new Date(dueDate) }),
                ...(frequency && { frequency }),
                ...(description !== undefined && { description }),
                ...(reminderDays !== undefined && { reminderDays })
            }
        });
        return res.status(200).json({ message: 'Bill updated', bill: updated });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.updateBill = updateBill;
const deleteBill = async (req, res) => {
    try {
        const existing = await prisma_1.default.bill.findFirst({ where: { id: req.params.id, userId: req.userId } });
        if (!existing)
            return res.status(404).json({ message: 'Bill not found' });
        await prisma_1.default.bill.delete({ where: { id: req.params.id } });
        return res.status(200).json({ message: 'Bill deleted' });
    }
    catch {
        return res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteBill = deleteBill;
//# sourceMappingURL=billController.js.map
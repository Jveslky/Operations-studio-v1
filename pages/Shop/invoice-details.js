/* =========================
   CONFIGURATION
========================= */

const invoices = [];

/* =========================
   PAGE ELEMENTS
========================= */

const invoiceDocument =
    document.getElementById(
        "invoice-document"
    );

const invoiceError =
    document.getElementById(
        "invoice-error"
    );

const invoiceNumber =
    document.getElementById(
        "invoice-number"
    );

const invoiceStatus =
    document.getElementById(
        "invoice-status"
    );

const invoiceCustomer =
    document.getElementById(
        "invoice-customer"
    );

const invoiceUnit =
    document.getElementById(
        "invoice-unit"
    );

const invoiceRepairOrder =
    document.getElementById(
        "invoice-repair-order"
    );

const invoiceCreatedDate =
    document.getElementById(
        "invoice-created-date"
    );

const invoiceDueDate =
    document.getElementById(
        "invoice-due-date"
    );

const invoicePaidDate =
    document.getElementById(
        "invoice-paid-date"
    );

const invoiceComplaint =
    document.getElementById(
        "invoice-complaint"
    );

const invoiceNotes =
    document.getElementById(
        "invoice-notes"
    );

const invoiceBreakdownSection =
    document.getElementById("invoice-breakdown-section");

const invoiceBreakdownList =
    document.getElementById("invoice-breakdown-list");

const invoiceTotal =
    document.getElementById(
        "invoice-total"
    );

const invoiceSubtotal = document.getElementById("invoice-subtotal");
const invoiceTax = document.getElementById("invoice-tax");
const invoiceTaxLabel = document.getElementById("invoice-tax-label");

const printInvoiceButton =
    document.getElementById(
        "print-invoice-button"
    );

const sendInvoiceButton =
    document.getElementById(
        "send-invoice-button"
    );

const sendInvoiceModal =
    document.getElementById(
        "send-invoice-modal"
    );

const closeSendInvoiceModalButton =
    document.getElementById(
        "close-send-invoice-modal"
    );

const cancelSendInvoiceButton =
    document.getElementById(
        "cancel-send-invoice"
    );

const emailInvoiceButton =
    document.getElementById(
        "email-invoice-button"
    );

const textInvoiceButton =
    document.getElementById(
        "text-invoice-button"
    );

const confirmInvoiceSentButton =
    document.getElementById(
        "confirm-invoice-sent"
    );

const sendInvoiceNumber =
    document.getElementById(
        "send-invoice-number"
    );

const sendInvoiceCustomer =
    document.getElementById(
        "send-invoice-customer"
    );

const sendInvoiceEmail =
    document.getElementById(
        "send-invoice-email"
    );

const sendInvoicePhone =
    document.getElementById(
        "send-invoice-phone"
    );

const sendInvoiceTotal =
    document.getElementById(
        "send-invoice-total"
    );

const sendInvoiceMessage =
    document.getElementById(
        "send-invoice-message"
    );

const markPaidButton =
    document.getElementById(
        "mark-paid-button"
    );




/* =========================
   STORAGE HELPERS
========================= */

function getInvoices() {
    return invoices;
}

function getInvoiceCustomer() {
    if (
        !currentInvoice ||
        !currentInvoice.customerId
    ) {
        if (!currentInvoice) {
            return null;
        }

        return {
            email: currentInvoice.customerEmail || "",
            phone: currentInvoice.customerPhone || ""
        };
    }

    return {
        email: currentInvoice.customerEmail || "",
        phone: currentInvoice.customerPhone || ""
    };
}

/* =========================
   DISPLAY HELPERS
========================= */

function formatCurrency(value) {
    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return "$0.00";
    }

    return amount.toLocaleString(
        "en-US",
        {
            style: "currency",
            currency: "USD"
        }
    );
}

function formatDate(value) {
    if (!value) {
        return "—";
    }

    const dateOnly = typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(value);
    const date = dateOnly
        ? new Date(value + "T12:00:00")
        : new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return value;
    }

    return date.toLocaleDateString(
        "en-US",
        {
            year: "numeric",
            month: "short",
            day: "numeric"
        }
    );
}

function getInvoiceDisplayStatus(invoice) {
    if (invoice.status === "Paid") {
        return "Paid";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate =
        invoice.dueDate
            ? new Date(
                `${invoice.dueDate}T00:00:00`
            )
            : null;

    if (
        invoice.status === "Sent" &&
        dueDate &&
        dueDate < today
    ) {
        return "Overdue";
    }

    if (invoice.status === "Sent" && invoice.paidTotal > 0) return "Partially Paid";
    return invoice.status || "Draft";
}

function renderInvoiceBreakdown(invoice) {
    const fees = invoice.feeSnapshot;

    invoiceBreakdownList.innerHTML = "";

    if (!fees) {
        invoiceBreakdownSection.hidden = true;
        return;
    }

    const rows = [
        {
            label: fees.laborHours
                ? `Labor (${fees.laborHours} hrs × ${formatCurrency(fees.laborRate)})`
                : "Regular labor",
            amount: fees.laborTotal,
            taxable: true
        },
        { label: "Prebuilt labor", amount: fees.prebuiltLaborTotal, taxable: true },
        { label: "Regular parts", amount: Number(fees.partsTotal||0)-Number(fees.prebuiltPartsTotal||0), taxable: true },
        { label: "Prebuilt parts", amount: fees.prebuiltPartsTotal, taxable: true },
        {
            label: "Shop supplies",
            amount: fees.shopSupplies,
            taxable: fees.shopSuppliesTaxable
        },
        {
            label: "Environmental / disposal",
            amount: fees.environmentalFee,
            taxable: fees.environmentalFeeTaxable
        },
        {
            label: fees.miscellaneousFeeLabel || "Miscellaneous fee",
            amount: fees.miscellaneousFee,
            taxable: fees.miscellaneousFeeTaxable
        },
        {
            label: "Discount",
            amount: -(Number(fees.discount) || 0),
            discount: true
        }
    ].filter(function (row) {
        return Number(row.amount) !== 0;
    });

    for(const job of fees.prebuiltJobs || []) {
        const summary=document.createElement('p');summary.textContent=`Prebuilt added: ${job.summary} (included in the totals below; subsequent estimate adjustments may apply)`;invoiceBreakdownList.appendChild(summary);
    }
    for (const supplement of fees.supplements || []) {
        const financials = window.trackRightSupplements.financials(supplement);
        rows.push({label:`Supplement ${supplement.supplement_number} · Rev. ${supplement.revision}: ${supplement.description} — Labor (${supplement.labor_hours} hrs × ${formatCurrency(supplement.labor_rate)})`,amount:financials.laborTotal,taxable:true});
        rows.push({label:`Supplement ${supplement.supplement_number}: Parts`,amount:supplement.parts_total,taxable:true});
        rows.push({label:`Supplement ${supplement.supplement_number}: Other charges`,amount:supplement.other_charges,taxable:supplement.other_taxable});
        rows.push({label:`Supplement ${supplement.supplement_number}: Discount`,amount:-Number(supplement.discount),discount:true});
    }
    rows.filter(row => Number(row.amount) !== 0).forEach(function (row) {
        const item = document.createElement("div");
        item.className = "invoice-breakdown-row";

        const description = document.createElement("span");
        description.textContent = row.label;

        if (
            !row.discount &&
            invoice.taxSnapshot?.taxable
        ) {
            const taxNote = document.createElement("small");
            taxNote.textContent = row.taxable
                ? "Taxable"
                : "Non-taxable";
            description.appendChild(taxNote);
        }

        const amount = document.createElement("strong");
        amount.textContent = formatCurrency(row.amount);
        if (row.discount) {
            amount.className = "invoice-discount-amount";
        }

        item.append(description, amount);
        invoiceBreakdownList.appendChild(item);
    });

    invoiceBreakdownSection.hidden = rows.length === 0;
}


/* =========================
   CURRENT INVOICE
========================= */

const pageParameters =
    new URLSearchParams(
        window.location.search
    );

let invoiceId =
    pageParameters.get("id");

let currentInvoice = null;

function findCurrentInvoice() {
    currentInvoice =
        getInvoices().find(
            function (invoice) {
                return (
                    String(invoice.id) ===
                    String(invoiceId)
                );
            }
    ) || null;
}


/* =========================
   RENDER INVOICE
========================= */

function setInvoiceVisible(visible) {
    for (const id of ["invoice-document", "invoice-billing", "invoice-actions"]) {
        document.getElementById(id).hidden = !visible;
    }
    if (!visible) {
        document.getElementById("invoice-payments").hidden = true;
        closeSendInvoiceModal();
    }
    invoiceError.hidden = visible;
    if (!visible) invoiceError.textContent = "Invoice not found or unavailable.";
}

function renderInvoice() {
    findCurrentInvoice();

    if (!currentInvoice) {
        setInvoiceVisible(false);
        return;
    }

    const billing = currentInvoice.billingSnapshot || {};
    document.getElementById("invoice-billing-summary").textContent = `${billing.termsDays ? "NET " + billing.termsDays : "Due Upon Receipt"} · ${billing.accountStatus === "hold" ? "Account on hold" : "Active account"}${billing.poRequired ? " · PO required" : ""}${billing.billingContact ? " · Billing contact: " + billing.billingContact : ""}`;
    const poField = document.getElementById("invoice-purchase-order");
    poField.value = currentInvoice.purchaseOrder || "";poField.disabled = currentInvoice.status !== "Draft";
    setInvoiceVisible(true);

    const displayStatus =
        getInvoiceDisplayStatus(
            currentInvoice
        );

    invoiceNumber.textContent =
        `Invoice #${currentInvoice.id}`;

    invoiceStatus.textContent =
        displayStatus;
    invoiceStatus.dataset.status = displayStatus;

    invoiceCustomer.textContent =
        currentInvoice.customer || "—";

    invoiceUnit.textContent =
        currentInvoice.unit || "—";

    invoiceRepairOrder.textContent =
        currentInvoice.repairOrderId
            ? `RO #${currentInvoice.repairOrderId}`
            : "One-off invoice";

    invoiceRepairOrder.href =
        currentInvoice.repairOrderId
            ? `repair-order-details.html?id=${currentInvoice.repairOrderId}`
            : "#";

    if (currentInvoice.repairOrderId) {
        invoiceRepairOrder.removeAttribute("aria-disabled");
        invoiceRepairOrder.tabIndex = 0;
    } else {
        invoiceRepairOrder.setAttribute("aria-disabled", "true");
        invoiceRepairOrder.tabIndex = -1;
    }

    invoiceCreatedDate.textContent =
        formatDate(
            currentInvoice.createdAt
        );

    invoiceDueDate.textContent =
        formatDate(
            currentInvoice.dueDate
        );

    invoicePaidDate.textContent =
        formatDate(
            currentInvoice.paidAt
        );

    invoiceComplaint.textContent =
        currentInvoice.complaint ||
        "No work description entered.";

    invoiceNotes.textContent =
        currentInvoice.notes ||
        "No invoice notes entered.";

    renderInvoiceBreakdown(currentInvoice);
    window.shopPayments.bind(currentInvoice, renderInvoice);

    invoiceSubtotal.textContent = formatCurrency(
        currentInvoice.subtotal ?? currentInvoice.total
    );
    invoiceTax.textContent = formatCurrency(
        currentInvoice.taxAmount || 0
    );
    invoiceTaxLabel.textContent = currentInvoice.taxSnapshot?.taxable
        ? `Tax (${Number(currentInvoice.taxSnapshot.rate || 0)}%)`
        : "Tax (exempt)";

    invoiceTotal.textContent =
        formatCurrency(
            currentInvoice.total
        );

    sendInvoiceButton.hidden =
        displayStatus === "Paid";

    sendInvoiceButton.textContent =
        displayStatus === "Draft" ? "Share Invoice" : "Send Reminder";

    markPaidButton.hidden =
        displayStatus === "Paid";
}


/* =========================
   STATUS UPDATES
========================= */

async function updateCurrentInvoiceStatus(
    newStatus
) {
    const invoices = getInvoices();

    const invoice =
        invoices.find(
            function (item) {
                return (
                    String(item.id) ===
                    String(invoiceId)
                );
            }
        );

    if (!invoice) {
        return;
    }

    const previousStatus=invoice.status;
    invoice.purchaseOrder=document.getElementById("invoice-purchase-order").value.trim();
    invoice.status = newStatus;

    if (
        newStatus === "Sent" &&
        !invoice.sentAt
    ) {
        invoice.sentAt =
            new Date().toISOString();
    }

    if (newStatus === "Paid") {
        invoice.paidAt =
            new Date().toISOString();
    }

    try {
        const savedInvoice = await window.trackRightInvoices.update(invoice);
        Object.assign(invoice, savedInvoice);
        renderInvoice();
    } catch (error) {
        invoice.status=previousStatus;
        console.error("Could not update invoice:", error);
        alert(error?.message || "Could not update this invoice.");
        throw error;
    }
}

const checkoutLinkButton = document.getElementById("invoice-checkout-link");
const checkoutStatus = document.getElementById("invoice-checkout-status");
let invoiceShareVersion = 0;

checkoutLinkButton.addEventListener("click", async function () {
    const version = invoiceShareVersion;
    this.disabled = true;
    checkoutStatus.textContent = "Creating a Stripe test payment link…";
    try {
        const { data, error } = await window.trackRightSupabase.functions.invoke("shop-online-payments", {
            body: { invoiceId: currentInvoice.recordId }
        });
        if (error || typeof data?.url !== "string" || new URL(data.url).origin !== "https://checkout.stripe.com") {
            throw new Error("Could not create a Stripe test payment link. Check the shop’s test setup and invoice balance.");
        }
        if (version !== invoiceShareVersion) return;
        if (!sendInvoiceMessage.value.includes(data.url)) {
            sendInvoiceMessage.value += `\n\nPay this invoice (Stripe test mode): ${data.url}`;
        }
        checkoutStatus.textContent = "Stripe test payment link added to the message.";
    } catch (error) {
        if (version === invoiceShareVersion) checkoutStatus.textContent = error.message;
    } finally {
        if (version === invoiceShareVersion) this.disabled = false;
    }
});

sendInvoiceButton.addEventListener(
    "click",
    function () {
        if (!currentInvoice) {
            return;
        }

        sendInvoiceNumber.textContent =
            `Invoice #${currentInvoice.id}`;

        sendInvoiceCustomer.textContent =
            currentInvoice.customer || "—";

        const isDraft = currentInvoice.status === "Draft";
        const amount = formatCurrency(isDraft ? currentInvoice.total : currentInvoice.balanceDue);
        document.getElementById("send-invoice-purpose").textContent =
            isDraft ? "Share Invoice" : "Payment Reminder";
        document.getElementById("send-invoice-amount-label").textContent =
            isDraft ? "Invoice Total" : "Balance Due";
        sendInvoiceTotal.textContent = amount;

        const customer =
            getInvoiceCustomer();

        sendInvoiceEmail.textContent =
            customer?.email || "No email on file";

        sendInvoicePhone.textContent =
            customer?.phone || "No phone on file";

        emailInvoiceButton.disabled = !customer?.email;
        textInvoiceButton.disabled = !customer?.phone;

        if (isDraft) {
            sendInvoiceMessage.value =
                `Invoice #${currentInvoice.id} is ready. Total due: ${amount}.`;
        } else {
            const due = currentInvoice.dueDate
                ? ` The due date is ${formatDate(currentInvoice.dueDate)}.`
                : "";
            sendInvoiceMessage.value =
                `A reminder that invoice #${currentInvoice.id} has a remaining balance of ${amount}.${due} Please contact us if you have any questions.`;
        }

        confirmInvoiceSentButton.hidden = !isDraft;
        document.getElementById("send-invoice-help").textContent = isDraft
            ? "Send using your email or text app, or another method. Then select “Confirm invoice sent” to update its status. This records your confirmation; it does not verify delivery."
            : "Review the message, then open your email or text app to send it.";

        invoiceShareVersion += 1;
        checkoutStatus.textContent = "";
        checkoutLinkButton.disabled = false;
        checkoutLinkButton.hidden =
            window.location.hostname !== "test-shop-combined.long-shift-test.pages.dev" ||
            currentInvoice.status !== "Sent" || currentInvoice.balanceDue <= 0 || !currentInvoice.recordId;
        sendInvoiceModal.hidden = false;
    }
);

function closeSendInvoiceModal() {
    invoiceShareVersion += 1;
    sendInvoiceModal.hidden = true;
}

closeSendInvoiceModalButton.addEventListener(
    "click",
    closeSendInvoiceModal
);

cancelSendInvoiceButton.addEventListener(
    "click",
    closeSendInvoiceModal
);

emailInvoiceButton.addEventListener(
    "click",
    async function () {
        if (!currentInvoice) {
            return;
        }

        const customer =
            getInvoiceCustomer();

        if (!customer?.email) {
            alert(
                "This customer does not have an email address on file."
            );
            return;
        }

        const subject =
            `Invoice #${currentInvoice.id}`;

        const message =
            sendInvoiceMessage.value.trim();

        window.location.href =
            `mailto:${customer.email}` +
            `?subject=${encodeURIComponent(subject)}` +
            `&body=${encodeURIComponent(message)}`;
    }
);

textInvoiceButton.addEventListener(
    "click",
    async function () {
        if (!currentInvoice) {
            return;
        }

        const customer =
            getInvoiceCustomer();

        if (!customer?.phone) {
            alert(
                "This customer does not have a phone number on file."
            );
            return;
        }

        const message =
            sendInvoiceMessage.value.trim();

        window.location.href =
            `sms:${customer.phone}` +
            `?body=${encodeURIComponent(message)}`;
    }
);

confirmInvoiceSentButton.addEventListener("click", async function () {
    if (!currentInvoice || currentInvoice.status !== "Draft") return;
    this.disabled = true;
    try {
        await updateCurrentInvoiceStatus("Sent");
        closeSendInvoiceModal();
    } finally {
        this.disabled = false;
    }
});

markPaidButton.addEventListener(
    "click",
    async function () {
        window.shopPayments.open();
    }
);

printInvoiceButton.addEventListener(
    "click",
    function () {
        window.print();
    }
);


/* =========================
   INITIAL LOAD
========================= */

async function initializeInvoiceDetails() {
    try {
        await window.trackRightInvoices.migrateBrowserInvoices();
        const cloudInvoices = await window.trackRightInvoices.list();
        invoices.splice(0, invoices.length, ...cloudInvoices);
        // Alerts carry the stable database UUID; older page links use the invoice number.
        // Resolve only from this authenticated shop's loaded invoices before any actions run.
        const linkedInvoice = cloudInvoices.find((item) =>
            String(item.id) === String(invoiceId) || item.recordId === invoiceId ||
            (item.legacyLocalId != null && String(item.legacyLocalId) === String(invoiceId)));
        if (linkedInvoice) invoiceId = String(linkedInvoice.id);
        renderInvoice();
        const context = await window.trackRightAuthReady;
        const query = new URLSearchParams(window.location.search);
        if (query.get("action") === "record-payment" && currentInvoice &&
            ["owner", "admin", "service_writer"].includes(context?.role) &&
            currentInvoice.status === "Sent" && currentInvoice.balanceDue > 0) {
            window.shopPayments.open();
        }
    } catch (error) {
        console.error("Could not load invoice:", error);
        setInvoiceVisible(false);
    }
}

initializeInvoiceDetails();



/* =========================
   FIND REPAIR ORDER
========================= */

(async function initializeRepairOrderDetails() {

const params =
    new URLSearchParams(window.location.search);

const repairOrderId =
    params.get("id");

let repairOrder = null;

try {
    await window.trackRightRepairOrders.migrateBrowserOrders();
    repairOrder = await window.trackRightRepairOrders.get(repairOrderId);
} catch (error) {
    console.error("Could not load repair order:", error);
}


/* =========================
   PAGE SETUP
========================= */

const billingContext = await window.trackRightAuthReady;
const billingSummary = document.getElementById("ro-billing-summary");
if (repairOrder && billingSummary && ["owner","admin","service_writer"].includes(billingContext.role)) {
    const b=repairOrder.billingSnapshot||{};
    billingSummary.textContent=`${b.termsDays ? "NET "+b.termsDays : "Due Upon Receipt"} · ${b.taxStatus==="exempt"?"Tax-exempt":b.taxStatus==="taxable"?"Taxable":"Shop tax default"}${b.poRequired?" · PO required":""}${b.billingContact?" · Billing contact: "+b.billingContact:""}`;
}
const detailPage =
    document.querySelector(".repair-detail-page");

if (!repairOrder) {
    detailPage.innerHTML = `
        <section class="detail-card">
            <h1>Repair order not found</h1>
            <p>This repair order does not exist or is no longer available.</p>
            <a class="secondary-btn" href="./repair-orders.html">
                Back to Repair Orders
            </a>
        </section>
    `;
} else {
    window.shopRoQuickContext={get order(){return repairOrder;},context:billingContext,onSaved(saved){repairOrder.customer=saved.customer_name;repairOrder.unit=saved.unit_name;repairOrder.updatedAt=saved.updated_at;document.getElementById('customer-name').textContent=repairOrder.customer;document.getElementById('unit-name').textContent=repairOrder.unit;}};
    document.dispatchEvent(new Event('shop-ro-ready'));
    const saveButton =
        document.querySelector("#save-button");

    const bottomSaveButton = document.querySelector("#save-bottom-button");
    bottomSaveButton.addEventListener("click", () => { if (!saveButton.disabled) saveButton.click(); });

    const closeButton =
        document.querySelector("#close-button");

    const statusDisplay =
        document.querySelector("#status-display");

    const statusSelect =
        document.querySelector("#status-select");

    const technicianSelect =
        document.querySelector("#technician-select");

    const prioritySelect =
        document.querySelector("#priority-select");

    const complaintInput =
        document.querySelector("#complaint");

    const partsNeededInput =
        document.querySelector("#parts-needed");

    const customerNotesInput =
        document.querySelector("#customer-notes");

    const technicianNotesInput =
        document.querySelector("#technician-notes");

    const laborHoursInput =
        document.querySelector("#labor-hours");

    const additionalTechnicianSelect =
        document.querySelector(
            "#additional-technician-select"
        );

    const additionalWorkInput =
        document.querySelector(
            "#additional-work-performed"
        );

    const estimateLaborHoursInput =
        document.getElementById("estimate-labor-hours");

    const estimateLaborRateInput =
        document.getElementById("estimate-labor-rate");

    const estimatePartsTotalInput =
        document.getElementById("estimate-parts-total");

    const estimateOtherChargesInput =
        document.getElementById("estimate-other-charges");

    const estimateShopSuppliesInput =
        document.getElementById("estimate-shop-supplies");

    const estimateShopSuppliesTaxableInput =
        document.getElementById("estimate-shop-supplies-taxable");

    const estimateEnvironmentalFeeInput =
        document.getElementById("estimate-environmental-fee");

    const estimateEnvironmentalFeeTaxableInput =
        document.getElementById("estimate-environmental-fee-taxable");

    const estimateMiscFeeLabelInput =
        document.getElementById("estimate-misc-fee-label");

    const estimateMiscFeeTaxableInput =
        document.getElementById("estimate-misc-fee-taxable");

    const estimateDiscountInput =
        document.getElementById("estimate-discount");

    const estimateTotalDisplay =
        document.getElementById("estimate-total");

    const estimateApprovalStatusInput =
        document.getElementById("estimate-approval-status");

    const estimateStatusDisplay =
        document.getElementById("estimate-status-display");

    const estimateNotesInput =
        document.getElementById("estimate-notes");


    const printEstimateButton =
        document.querySelector("#print-estimate-button");

    const sendEstimateButton =
        document.querySelector("#send-estimate-button");

    const sendEstimateModal =
        document.querySelector("#send-estimate-modal");

    const closeSendEstimateModalButton =
        document.querySelector("#close-send-estimate-modal");

    const emailEstimateButton =
        document.querySelector("#email-estimate-button");

    const textEstimateButton =
        document.querySelector("#text-estimate-button");

    const sendPreviewCustomer =
        document.querySelector("#send-preview-customer");

    const sendPreviewEmail =
        document.querySelector("#send-preview-email");

    const sendPreviewPhone =
        document.querySelector("#send-preview-phone");

    const sendPreviewTotal =
        document.querySelector("#send-preview-total");

    const sendPreviewMessage =
        document.querySelector("#send-preview-message");

    const createInvoiceButton =
        document.getElementById(
            "create-invoice-button"
        );

    function addTechnicianOption(list, value) {
        if (!list || !value) {
            return;
        }

        const alreadyExists =
            Array.from(list.options).some(function (option) {
                return option.value === value;
            });

        if (!alreadyExists) {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            list.appendChild(option);
        }
    }

    async function loadTechnicianOptions() {
        const technicianList = technicianSelect;
        const additionalTechnicianList = additionalTechnicianSelect;

        addTechnicianOption(
            technicianList,
            repairOrder.technician
        );
        addTechnicianOption(
            additionalTechnicianList,
            repairOrder.additionalTechnician
        );

        // Select the saved values after adding historical options, before awaiting.
        technicianSelect.value = repairOrder.technician || "Unassigned";
        additionalTechnicianSelect.value = repairOrder.additionalTechnician || "";

        try {
            await window.trackRightAuthReady;

            const { data, error } =
                await window.trackRightSupabase.rpc(
                    "list_shop_schedule_members"
                );

            if (error) {
                throw error;
            }

            (data || []).forEach(function (member) {
                const technicianName =
                    member.email || "";

                addTechnicianOption(
                    technicianList,
                    technicianName
                );
                addTechnicianOption(
                    additionalTechnicianList,
                    technicianName
                );
            });
            // Directory results must not overwrite a choice made while awaiting them.
        } catch (error) {
            console.error(
                "Could not load active technicians:",
                error
            );
        }
    }


    function getNumberValue(input) {
        const value = Number(input.value);

        return Number.isFinite(value)
            ? value
            : 0;
    }

    function setEstimateNumberValue(input, value) {
        const number = Number(value);

        input.value =
            Number.isFinite(number) && number !== 0
                ? String(number)
                : "";
    }

    function calculateEstimateTotal() {
        const laborHours =
            getNumberValue(estimateLaborHoursInput);

        const laborRate =
            getNumberValue(estimateLaborRateInput);

        const partsTotal =
            getNumberValue(estimatePartsTotalInput);

        const otherCharges =
            getNumberValue(estimateOtherChargesInput);

        const shopSupplies =
            getNumberValue(estimateShopSuppliesInput);

        const environmentalFee =
            getNumberValue(estimateEnvironmentalFeeInput);

        const discount =
            getNumberValue(estimateDiscountInput);

        const laborTotal =
            laborHours * laborRate;

        return (
            laborTotal +
            Number(repairOrder.estimatePrebuiltLaborTotal || 0) +
            partsTotal +
            shopSupplies +
            environmentalFee +
            otherCharges -
            discount
        );
    }

    let estimateTaxSettings = null;
    let estimateTaxFailed = false;
    function estimateFinancials() {
        if (!estimateTaxSettings) throw new Error('Tax unavailable. Reload before sharing this estimate.');
        return window.shopEstimateTax.totals(currentApprovalEstimate(), estimateTaxSettings);
    }
    function renderEstimateTotal() {
        const allocation=document.getElementById('prebuilt-allocation-summary');
        if(allocation){const pb=window.shopPrebuiltPricing.totals(repairOrder.estimatePrebuiltJobs||[]);allocation.textContent=`Regular labor: $${(getNumberValue(estimateLaborHoursInput)*getNumberValue(estimateLaborRateInput)).toFixed(2)} · Prebuilt labor: $${pb.labor.toFixed(2)} · Regular parts: $${(getNumberValue(estimatePartsTotalInput)-pb.parts).toFixed(2)} · Prebuilt parts: $${pb.parts.toFixed(2)} · Expected prebuilt job time: ${pb.expectedHours} h. Actual time worked is recorded separately.`;}

        const subtotal = Math.round(Math.max(0, calculateEstimateTotal()) * 100) / 100;
        document.getElementById('estimate-subtotal').textContent = window.shopEstimateTax.money(subtotal);
        const available = Boolean(estimateTaxSettings);
        printEstimateButton.disabled = !available;
        sendEstimateButton.disabled = !available;
        if (!available) {
            document.getElementById('estimate-tax-label').textContent = 'Tax';
            document.getElementById('estimate-tax-amount').textContent = estimateTaxFailed ? 'Unavailable' : 'Loading…';
            estimateTotalDisplay.textContent = 'Pending tax';
            document.getElementById('estimate-tax-message').textContent = estimateTaxFailed
                ? 'Could not load tax settings. Reload before printing or sharing this estimate.' : 'Loading shop and customer tax settings…';
            return;
        }
        const financials = estimateFinancials();
        document.getElementById('estimate-tax-label').textContent = financials.label;
        document.getElementById('estimate-tax-amount').textContent = window.shopEstimateTax.money(financials.tax);
        estimateTotalDisplay.textContent = window.shopEstimateTax.money(financials.total);
        document.getElementById('estimate-tax-message').textContent = 'Includes applicable tax using current shop and customer settings.';
    }

    const stockEditor = window.shopROInventory ? await window.shopROInventory.mount({
        order: repairOrder, totalInput: estimatePartsTotalInput,
        changed: () => { hasUnsavedChanges = true; renderEstimateTotal(); }
    }) : null;

    if(window.shopPrebuiltApply) await window.shopPrebuiltApply.mount({order:repairOrder,stockEditor,
        fields:{rate:estimateLaborRateInput,hours:estimateLaborHoursInput,parts:estimatePartsTotalInput,other:estimateOtherChargesInput,otherTaxable:estimateMiscFeeTaxableInput,otherLabel:estimateMiscFeeLabelInput,notes:estimateNotesInput},
        changed:()=>{hasUnsavedChanges=true;renderEstimateTotal();}});

    function currentApprovalEstimate() {
        return {...repairOrder, ...(stockEditor ? {estimateStockLines: stockEditor.lines()} : {}),
            complaint: complaintInput.value.trim(), partsNeeded: partsNeededInput.value.trim(),
            estimateLaborHours: getNumberValue(estimateLaborHoursInput), estimateLaborRate: getNumberValue(estimateLaborRateInput),
            estimatePartsTotal: getNumberValue(estimatePartsTotalInput), estimateOtherCharges: getNumberValue(estimateOtherChargesInput),
            estimateShopSupplies: getNumberValue(estimateShopSuppliesInput), estimateShopSuppliesTaxable: estimateShopSuppliesTaxableInput.checked,
            estimateEnvironmentalFee: getNumberValue(estimateEnvironmentalFeeInput), estimateEnvironmentalFeeTaxable: estimateEnvironmentalFeeTaxableInput.checked,
            estimateMiscFeeLabel: estimateMiscFeeLabelInput.value.trim(), estimateMiscFeeTaxable: estimateMiscFeeTaxableInput.checked,
            estimateDiscount: getNumberValue(estimateDiscountInput), estimateTotal: Math.max(0, calculateEstimateTotal()),
            estimateNotes: estimateNotesInput.value.trim()};
    }
    const approvalAudit = window.createEstimateApprovalAudit(repairOrder, currentApprovalEstimate, order => {
        if (!estimateTaxSettings) throw new Error('Tax settings unavailable. Reload before recording authorization.');
        return window.shopEstimateTax.totals(order, estimateTaxSettings);
    });

    function renderEstimateStatus() {
        const status =
            estimateApprovalStatusInput.value;

        estimateStatusDisplay.textContent =
            status;

        estimateStatusDisplay.className =
            `estimate-status estimate-${status.toLowerCase()}`;
    }

    [
        estimateLaborHoursInput,
        estimateLaborRateInput,
        estimatePartsTotalInput,
        estimateShopSuppliesInput,
        estimateEnvironmentalFeeInput,
        estimateOtherChargesInput,
        estimateDiscountInput,
        estimateShopSuppliesTaxableInput,
        estimateEnvironmentalFeeTaxableInput,
        estimateMiscFeeTaxableInput
    ].forEach(function (input) {
        input.addEventListener(
            "input",
            renderEstimateTotal
        );
    });

    estimateApprovalStatusInput.addEventListener(
        "change",
        renderEstimateStatus
    );

    /* =========================
       DISPLAY ORDER DATA
    ========================= */

    document.querySelector("#ro-number").textContent =
        `Repair Order #${repairOrder.id}`;

    document.querySelector("#customer-name").textContent =
        repairOrder.customer || "No customer entered";

    document.querySelector("#unit-name").textContent =
        repairOrder.unit || "No unit entered";

    function showWorkflowStatus(status) {
        statusDisplay.dataset.workflowStatus = status;
        statusDisplay.textContent = status === "Complete" ? "Collected / Closed" : status;
    }

    showWorkflowStatus(repairOrder.status || "Open");

    // Keep a historical status selected until the user chooses a core status.
    const currentStatus = repairOrder.status || "Open";
    if (!Array.from(statusSelect.options).some(option => option.value === currentStatus)) {
        const legacyOption = document.createElement("option");
        legacyOption.value = currentStatus;
        legacyOption.textContent = currentStatus + " (previous status)";
        statusSelect.appendChild(legacyOption);
    }
    statusSelect.value = currentStatus;

    technicianSelect.value =
        repairOrder.technician || "Unassigned";

    prioritySelect.value =
        repairOrder.priority || "Medium";

    complaintInput.value =
        repairOrder.complaint || "";

    partsNeededInput.value =
        repairOrder.partsNeeded || "";

    customerNotesInput.value =
        repairOrder.customerNotes || "";

    technicianNotesInput.value =
        repairOrder.technicianNotes || "";

    if (laborHoursInput) {
        laborHoursInput.value =
            repairOrder.laborHours || 0;
    }

    if (additionalTechnicianSelect) {
        additionalTechnicianSelect.value =
            repairOrder.additionalTechnician || "";
    }

    if (additionalWorkInput) {
        additionalWorkInput.value =
            repairOrder.additionalWorkPerformed || "";
    }

    setEstimateNumberValue(
        estimateLaborHoursInput,
        repairOrder.estimateLaborHours
    );

    setEstimateNumberValue(
        estimateLaborRateInput,
        repairOrder.estimateLaborRate
    );

    setEstimateNumberValue(
        estimatePartsTotalInput,
        repairOrder.estimatePartsTotal
    );

    setEstimateNumberValue(
        estimateOtherChargesInput,
        repairOrder.estimateOtherCharges
    );

    setEstimateNumberValue(
        estimateShopSuppliesInput,
        repairOrder.estimateShopSupplies
    );

    estimateShopSuppliesTaxableInput.checked =
        repairOrder.estimateShopSuppliesTaxable !== false;

    setEstimateNumberValue(
        estimateEnvironmentalFeeInput,
        repairOrder.estimateEnvironmentalFee
    );

    estimateEnvironmentalFeeTaxableInput.checked =
        repairOrder.estimateEnvironmentalFeeTaxable === true;

    estimateMiscFeeLabelInput.value =
        repairOrder.estimateMiscFeeLabel || "";

    estimateMiscFeeTaxableInput.checked =
        repairOrder.estimateMiscFeeTaxable !== false;

    setEstimateNumberValue(
        estimateDiscountInput,
        repairOrder.estimateDiscount
    );

    estimateApprovalStatusInput.value =
        repairOrder.estimateApprovalStatus || "Draft";

    estimateNotesInput.value =
        repairOrder.estimateNotes || "";

    renderEstimateTotal();
    window.shopEstimateTax.resolve(window.trackRightSupabase, billingContext.shopId, repairOrder.customerId)
        .then(settings => { estimateTaxSettings = settings; renderEstimateTotal(); approvalAudit.refresh(); })
        .catch(error => { console.error('Could not load estimate tax:', error); estimateTaxFailed = true; renderEstimateTotal(); });
    renderEstimateStatus();
    loadTechnicianOptions();


    /* =========================
       UNSAVED CHANGES
    ========================= */

    let hasUnsavedChanges = false;
    window.createSupplementalEstimates(repairOrder, () => hasUnsavedChanges);

    const editableFields = [
        complaintInput,
        partsNeededInput,
        customerNotesInput,
        technicianNotesInput,
        laborHoursInput,
        statusSelect,
        technicianSelect,
        prioritySelect,
        additionalTechnicianSelect,
        additionalWorkInput,
        estimateLaborHoursInput,
        estimateLaborRateInput,
        estimatePartsTotalInput,
        estimateShopSuppliesInput,
        estimateShopSuppliesTaxableInput,
        estimateEnvironmentalFeeInput,
        estimateEnvironmentalFeeTaxableInput,
        estimateOtherChargesInput,
        estimateMiscFeeLabelInput,
        estimateMiscFeeTaxableInput,
        estimateDiscountInput,
        estimateApprovalStatusInput,
        estimateNotesInput
    ];

    const canWriteRepairOrder = window.trackRightCan("repair_orders.write");
    const canUpdateWork = window.trackRightCan("repair_orders.update_work");
    const workFields = new Set([
        statusSelect,
        technicianNotesInput,
        laborHoursInput,
        additionalWorkInput
    ]);

    editableFields.forEach(function (field) {
        if (!field) return;
        field.disabled = canWriteRepairOrder
            ? false
            : !(canUpdateWork && workFields.has(field));
    });

    const offlineNoteControl = (canWriteRepairOrder || canUpdateWork)
        ? window.shopOfflineNotes.mount({context: billingContext, order: repairOrder, noteInput: technicianNotesInput, legacyOnly:true}) : null;

    let legacyNotes = null;
    if (offlineNoteControl) offlineNoteControl.then(control => { legacyNotes = control; offlineROControl?.sync(); }).catch(()=>{});
    const roDraftInputs = {technician_notes:technicianNotesInput,labor_hours:laborHoursInput,additional_work_performed:additionalWorkInput};
    if (canWriteRepairOrder) Object.assign(roDraftInputs, {complaint:complaintInput,parts_needed:partsNeededInput,customer_notes:customerNotesInput,priority:prioritySelect});
    const tabKey='longshift.offline.ro.tab.id';
    let offlineTabId;try{offlineTabId=sessionStorage.getItem(tabKey)||crypto.randomUUID();sessionStorage.setItem(tabKey,offlineTabId);}catch(_){}
    const offlineROControl = (canWriteRepairOrder || canUpdateWork) && window.shopOfflineRO
        ? window.shopOfflineRO.mount({context:billingContext,order:repairOrder,inputs:roDraftInputs,
            onlineOnlyInputs:editableFields.filter(e=>e&&!Object.values(roDraftInputs).includes(e)),
            interactionOnlyInputs:[...document.querySelectorAll('#approval-fields input, #approval-fields select, #approval-fields textarea, #approval-repeat, #approval-authorized-amount')],
            onReload:()=>{hasUnsavedChanges=false;window.location.reload();},
            canSync:()=>!!legacyNotes&&!legacyNotes.blocksOrderSave(),tabId:offlineTabId,host:detailPage}) : null;
    const recoveryEnabled = offlineROControl?.context.project === 'amikoqrqutnpojtcyjlx'
        || ['test-shop-combined.long-shift-test.pages.dev', 'test-pilot-offline-candidate.long-shift-test.pages.dev'].includes(window.location.hostname);
    if(offlineROControl && navigator.onLine && recoveryEnabled && 'serviceWorker' in navigator){
        const ready=document.createElement('p');ready.setAttribute('role','status');ready.textContent='Preparing same-tab offline RO recovery…';detailPage.prepend(ready);
        try{
            const project=offlineROControl.context.project;
            const sessionKey=window.trackRightSupabase.auth.storageKey;
            if(!sessionKey)throw Error('Session key unavailable');
            sessionStorage.setItem('longshift.offline.ro.tab.v2',JSON.stringify({version:2,project,sessionKey,shop:billingContext.shopId,actor:billingContext.user.id,ro:repairOrder.recordId,label:String(repairOrder.id),expected:repairOrder.updatedAt,base:offlineROControl.base,tab:offlineROControl.tab,capturedAt:Date.now()}));
            const worker=new URL('./offline-note-sw.js?v=13',location.href).href;
            const verify=async()=>{
                if(navigator.serviceWorker.controller?.scriptURL!==worker){ready.textContent='Offline recovery is installing. Keep this tab online until ready.';return;}
                const cache=await caches.open('longshift-offline-ro-shell-v13');
                for(const file of ['./offline-note-recovery','./offline-note-recovery.js?v=6','./shop-offline-ro.js?v=20261105-6'])if(!await cache.match(new URL(file,location.href).href))throw Error('Recovery file missing');
                ready.hidden=true;
            };
            const failed=()=>{ready.textContent='Offline reopening unavailable. Keep this page open while disconnected.';};
            navigator.serviceWorker.addEventListener('controllerchange',()=>verify().catch(failed));
            navigator.serviceWorker.getRegistration(new URL('./',location.href).href).then(reg=>{
                if(reg&&![reg.active,reg.installing,reg.waiting].some(w=>w&&new URL(w.scriptURL).pathname===new URL(worker).pathname))throw Error('Another offline worker controls this page');
                return navigator.serviceWorker.register(worker,{scope:'./'});
            }).then(verify).catch(failed);
        }catch(_){ready.textContent='Offline reopening unavailable. Keep this page open while disconnected.';}
    }

    saveButton.hidden = !canWriteRepairOrder && !canUpdateWork;
    bottomSaveButton.hidden = saveButton.hidden;
    createInvoiceButton.hidden = !window.trackRightCan("invoices.write");
    sendEstimateButton.hidden = !canWriteRepairOrder;

    editableFields.forEach(field => {
        if (!field) {
            return;
        }

        field.addEventListener("input", function () {
            hasUnsavedChanges = true;
        });

        field.addEventListener("change", function () {
            hasUnsavedChanges = true;
        });
    });

    document.querySelectorAll('#approval-fields input, #approval-fields select, #approval-fields textarea, #approval-repeat, #approval-authorized-amount').forEach(field => {
        field.addEventListener('input', () => { hasUnsavedChanges = true; });
        field.addEventListener('change', () => { hasUnsavedChanges = true; });
    });

    statusSelect.addEventListener("change", function () {
        showWorkflowStatus(statusSelect.value);
    });


    /* =========================
       SAVE REPAIR ORDER
    ========================= */

    saveButton.addEventListener("click", async function () {
        if (saveButton.disabled) return;
        if (!navigator.onLine) {
            if(!offlineROControl){alert('Offline saving is unavailable. Keep this page open and reconnect before saving.');return;}
            const saved=await offlineROControl.queue();
            if(saved && offlineROControl.unsupportedChanged())alert('Work details are saved on this computer. Status, assignments, approvals and billing changes still need a connection.');
            return;
        }
        if(offlineROControl?.blocksOrderSave()){alert('Check the save message above before saving this repair order again.');return;}
        if (offlineNoteControl) {
            let control; try { control = await offlineNoteControl; } catch (_) { alert('Device note storage could not be checked. Your repair-order changes have not been saved.'); return; }
            if (control.blocksOrderSave()) { alert('A device note is pending, needs review, or has just synced. Review it and reopen this repair order before saving other changes.'); return; }
        }
        saveButton.disabled = true;
        bottomSaveButton.disabled = true;
        repairOrder.customer =
            repairOrder.customer || "";

        repairOrder.unit =
            repairOrder.unit || "";

        repairOrder.complaint =
            complaintInput.value.trim();

        repairOrder.partsNeeded =
            partsNeededInput.value.trim();

        repairOrder.customerNotes =
            customerNotesInput.value.trim();

        repairOrder.technicianNotes =
            technicianNotesInput.value.trim();

        repairOrder.laborHours =
            laborHoursInput
                ? Number(laborHoursInput.value) || 0
                : repairOrder.laborHours || 0;

        repairOrder.status =
            statusSelect.value;

        repairOrder.technician =
            technicianSelect.value;

        repairOrder.priority =
            prioritySelect.value;

        repairOrder.additionalTechnician =
            additionalTechnicianSelect
                ? additionalTechnicianSelect.value
                : "";

        repairOrder.additionalWorkPerformed =
            additionalWorkInput
                ? additionalWorkInput.value.trim()
                : "";

        repairOrder.estimateLaborHours =
            getNumberValue(estimateLaborHoursInput);

        repairOrder.estimateLaborRate =
            getNumberValue(estimateLaborRateInput);

        if (stockEditor) repairOrder.estimateStockLines = stockEditor.lines();

        repairOrder.estimatePartsTotal =
            getNumberValue(estimatePartsTotalInput);

        repairOrder.estimateOtherCharges =
            getNumberValue(estimateOtherChargesInput);

        repairOrder.estimateShopSupplies =
            getNumberValue(estimateShopSuppliesInput);

        repairOrder.estimateShopSuppliesTaxable =
            estimateShopSuppliesTaxableInput.checked;

        repairOrder.estimateEnvironmentalFee =
            getNumberValue(estimateEnvironmentalFeeInput);

        repairOrder.estimateEnvironmentalFeeTaxable =
            estimateEnvironmentalFeeTaxableInput.checked;

        repairOrder.estimateMiscFeeLabel =
            estimateMiscFeeLabelInput.value.trim();

        repairOrder.estimateMiscFeeTaxable =
            estimateMiscFeeTaxableInput.checked;

        repairOrder.estimateDiscount =
            getNumberValue(estimateDiscountInput);

        repairOrder.estimateTotal =
            Math.max(0, calculateEstimateTotal());

        repairOrder.estimateApprovalStatus =
            estimateApprovalStatusInput.value;

        repairOrder.estimateNotes =
            estimateNotesInput.value.trim();


        /* Required complaint */

        if (!repairOrder.complaint) {
            repairOrder.status = "Needs Info";
            statusSelect.value = "Needs Info";
            showWorkflowStatus("Needs Info");
        }


        /* Technician required for active work */

        if (
            repairOrder.status === "In Progress" &&
            repairOrder.technician === "Unassigned" &&
            repairOrder.estimateApprovalStatus !== "Approved"
        ) {
            repairOrder.status = "Needs Info";
            statusSelect.value = "Needs Info";
            showWorkflowStatus("Needs Info");
        }


        try {
            repairOrder.approvalRequest = await approvalAudit.prepare(repairOrder);
            repairOrder = await window.trackRightRepairOrders.update(repairOrder);
            hasUnsavedChanges = false;
            window.location.href = "./repair-orders.html";
        } catch (error) {
            console.error("Could not save repair order:", error);
            if(offlineROControl && (!navigator.onLine || /fetch|network|connection|timeout/i.test(error?.message||''))){
                const retained=await offlineROControl.queue();
                if(retained && offlineROControl.unsupportedChanged())alert('The full save could not be confirmed. Work details are retained on this computer; check status, assignments, approvals and billing when reconnected.');
            }else alert(error?.message || "Could not save this repair order. Please retry.");
            saveButton.disabled = false;
            bottomSaveButton.disabled = false;
        }
    });


    /* =========================
       CLOSE REPAIR ORDER
    ========================= */

    closeButton.addEventListener("click", function () {
        if (hasUnsavedChanges) {
            const shouldClose = confirm(
                "You have unsaved changes. Close without saving?"
            );

            if (!shouldClose) {
                return;
            }
        }

        window.location.href =
            "./repair-orders.html";

    });

    createInvoiceButton?.addEventListener(
        "click",
        async function () {
            createInvoiceButton.disabled = true;
            try {
                const invoices = await window.trackRightInvoices.list();
                const existingInvoice = invoices.find(function (invoice) {
                    return invoice.repairOrderRecordId === repairOrder.recordId ||
                        String(invoice.repairOrderId) === String(repairOrder.id);
                });
                window.location.href = existingInvoice
                    ? `invoice-details.html?id=${encodeURIComponent(existingInvoice.id)}`
                    : `invoices.html?repairOrderId=${encodeURIComponent(repairOrder.id)}`;
            } catch (error) {
                console.error("Could not check repair-order invoice:", error);
                alert(error?.message || "Could not open invoicing. Please retry.");
                createInvoiceButton.disabled = false;
            }
        }
    );
         

    printEstimateButton.addEventListener(
        "click",
        function () {
            window.print();
        }
    );

    async function getEstimateCustomer() {
        if (!repairOrder.customerId) {
            return null;
        }

        const authContext = await window.trackRightAuthReady;
        const { data, error } = await window.trackRightSupabase
            .from("Customers")
            .select("id,name,email,phone")
            .eq("shop_id", authContext.shopId)
            .eq("id", repairOrder.customerId)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }

    function getEstimateMessage() {
        return [
            `Hello,`,
            ``,
            `An estimate has been prepared for ${repairOrder.unit || "your unit"}.`,
            `Repair Order: #${repairOrder.id}`,
            ...window.shopEstimateTax.lines(estimateFinancials()),
            ``,
            `Please contact us with approval or any questions.`
        ].join("\n");
    }
    async function openSendEstimateModal() {
        const customer = await getEstimateCustomer();

        const estimateTotal = window.shopEstimateTax.money(estimateFinancials().total);

        sendPreviewCustomer.textContent =
            customer?.name ||
            repairOrder.customer ||
            "Not available";

        sendPreviewEmail.textContent =
            customer?.email ||
            "No email saved";

        sendPreviewPhone.textContent =
            customer?.phone ||
            "No phone saved";

        sendPreviewTotal.textContent =
            estimateTotal;

        sendPreviewMessage.value =
            getEstimateMessage();

        sendEstimateModal.hidden = false;
        sendPreviewMessage.focus();
    }

    function closeSendEstimateModal() {
        sendEstimateModal.hidden = true;
        sendEstimateButton.focus();
    }

    sendEstimateButton.addEventListener(
        "click",
        openSendEstimateModal
    );

    closeSendEstimateModalButton.addEventListener(
        "click",
        closeSendEstimateModal
    );

    sendEstimateModal.addEventListener(
        "click",
        function (event) {
            if (event.target === sendEstimateModal) {
                closeSendEstimateModal();
            }
        }
    );

    document.addEventListener(
        "keydown",
        function (event) {
            if (
                event.key === "Escape" &&
                !sendEstimateModal.hidden
            ) {
                closeSendEstimateModal();
            }
        }
    );

    async function markEstimateAsSent() {
        estimateApprovalStatusInput.value = "Sent";

        estimateStatusDisplay.textContent = "Sent";
        estimateStatusDisplay.className =
            "estimate-status estimate-sent";

        repairOrder.estimateApprovalStatus = "Sent";
        repairOrder = await window.trackRightRepairOrders.update(repairOrder);
    }

    emailEstimateButton.addEventListener(
        "click",
        async function () {
        const customer = await getEstimateCustomer();

            if (!customer || !customer.email) {
                alert(
                    "This customer does not have an email address saved."
                );

                return;
            }

            const subject =
                `Estimate for Repair Order #${repairOrder.id}`;

            const message =
                sendPreviewMessage.value;

            await markEstimateAsSent();
            closeSendEstimateModal();

            window.location.href =
                `mailto:${encodeURIComponent(customer.email)}` +
                `?subject=${encodeURIComponent(subject)}` +
                `&body=${encodeURIComponent(message)}`;
        }
    );

    textEstimateButton.addEventListener(
        "click",
        async function () {
            const customer = await getEstimateCustomer();

            if (!customer || !customer.phone) {
                alert(
                    "This customer does not have a phone number saved."
                );

                return;
            }

            const message =
                sendPreviewMessage.value;

            await markEstimateAsSent();
            closeSendEstimateModal();

            window.location.href =
                `sms:${customer.phone}` +
                `?body=${encodeURIComponent(message)}`;
        }
    );
}
}());

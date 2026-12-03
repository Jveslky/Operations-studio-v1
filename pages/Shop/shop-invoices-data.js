(function(){
    "use strict";
    const client=window.trackRightSupabase;
    let contextPromise=null;
    function context(){
        if(!contextPromise){
            contextPromise=Promise.resolve(window.trackRightAuthReady).then(function(value){
                if(!value?.shopId||!value?.user?.id) throw new Error("Your shop session is unavailable.");
                return value;
            });
        }
        return contextPromise;
    }
    function amount(value){const parsed=Number(value);return Number.isFinite(parsed)?parsed:0;}
    function model(row){return {
        id:String(row.invoice_number),recordId:row.id,legacyLocalId:row.legacy_local_id,
        repairOrderId:row.repair_order_number?String(row.repair_order_number):"",
        repairOrderRecordId:row.repair_order_id,sourceType:row.source_type,
        customerId:row.customer_id||"",customer:row.customer_name||"",
        customerEmail:row.customer_email||"",customerPhone:row.customer_phone||"",
        unitId:row.unit_id||"",unit:row.unit_name||"",complaint:row.complaint||"",
        subtotal:amount(row.subtotal),taxAmount:amount(row.tax_amount),total:amount(row.total),
        paidTotal:amount(row.paid_total),balanceDue:row.balance_due==null?(row.status==="Paid"?0:amount(row.total)):amount(row.balance_due),
        billingSnapshot:row.billing_snapshot||{},purchaseOrder:row.purchase_order||"",
        taxSnapshot:row.tax_snapshot||{},feeSnapshot:row.fee_snapshot,
        status:row.status||"Draft",dueDate:row.due_date||"",notes:row.notes||"",
        sentAt:row.sent_at,paidAt:row.paid_at,createdAt:row.created_at,updatedAt:row.updated_at
    };}
    function row(invoice,ctx,identity){
        const value={
            repair_order_id:invoice.repairOrderRecordId||null,
            repair_order_number:invoice.repairOrderId?Number(invoice.repairOrderId):null,
            source_type:invoice.sourceType||"repair-order",customer_id:invoice.customerId?String(invoice.customerId):null,
            unit_id:invoice.unitId?String(invoice.unitId):null,customer_name:invoice.customer||"",
            customer_email:invoice.customerEmail||"",customer_phone:invoice.customerPhone||"",
            unit_name:invoice.unit||"",complaint:invoice.complaint||"",subtotal:amount(invoice.subtotal),
            tax_amount:amount(invoice.taxAmount),total:amount(invoice.total),tax_snapshot:invoice.taxSnapshot||{},
            fee_snapshot:invoice.feeSnapshot||null,status:invoice.status||"Draft",due_date:invoice.dueDate||null,
            purchase_order:invoice.purchaseOrder||"",notes:invoice.notes||"",sent_at:invoice.sentAt||null,paid_at:invoice.paidAt||null
        };
        if(identity){value.shop_id=ctx.shopId;value.created_by=ctx.user.id;}
        return value;
    }
    async function list() {
        const ctx=await context(),rows=[],size=500;
        for(let offset=0;;offset+=size){
            const result=await client.from("shop_invoices").select("*").eq("shop_id",ctx.shopId).order("invoice_number",{ascending:false}).order("id").range(offset,offset+size-1);
            if(result.error)throw result.error;rows.push(...(result.data||[]));
            if((result.data||[]).length<size)return rows.map(model);
        }
    }
    async function get(identifier) {
        if(identifier==null||identifier==='')return null;
        const ctx=await context(),value=String(identifier);
        const field=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)?'id':/^\d+$/.test(value)?'invoice_number':'legacy_local_id';
        const read=key=>client.from("shop_invoices").select("*").eq("shop_id",ctx.shopId).eq(key,value).maybeSingle();
        let result=await read(field);if(result.error)throw result.error;
        if(!result.data&&field==='invoice_number')result=await read('legacy_local_id');if(result.error)throw result.error;
        return result.data?model(result.data):null;
    }
    async function create(invoice){const ctx=await context();const result=await client.from("shop_invoices").insert(row(invoice,ctx,true)).select("*").single();if(result.error)throw result.error;return model(result.data);}
    async function update(invoice){const ctx=await context();const result=await client.from("shop_invoices").update(row(invoice,ctx,false)).eq("id",invoice.recordId).eq("shop_id",ctx.shopId).select("*").single();if(result.error)throw result.error;return model(result.data);}
    async function migrateBrowserInvoices(){
        const ctx=await context(),key=`track-right-invoices-migrated:${ctx.shopId}`;
        if(localStorage.getItem(key))return;
        let invoices=[];try{invoices=JSON.parse(localStorage.getItem("track-right-invoices"))||[];}catch(error){console.warn("Could not read browser invoices",error);}
        if(!Array.isArray(invoices))invoices=[];
        // Browser storage is shared across shops; untagged invoices have no safe owner.
        invoices=invoices.filter(function(invoice){
            const sourceShopId=invoice?.shop_id||invoice?.shopId||invoice?.sourceShopId;
            return String(sourceShopId||"")===String(ctx.shopId);
        });
        if(!invoices.length){localStorage.setItem(key,new Date().toISOString());return;}
        const shopName=ctx.shop?.name||"this shop";
        if(!window.confirm(`${invoices.length} browser-only invoice${invoices.length===1?"":"s"} were found. Import them into ${shopName}?\n\nChoose Cancel if they belong to another shop.`))return;
        for(const invoice of invoices){
            const value=row(invoice,ctx,true);value.legacy_local_id=String(invoice.id);value.invoice_number=Number(invoice.id)||null;
            const existing=await client.from("shop_invoices").select("id").eq("shop_id",ctx.shopId).eq("legacy_local_id",value.legacy_local_id).maybeSingle();
            if(existing.error)throw existing.error;if(existing.data)continue;
            const result=await client.from("shop_invoices").insert(value);if(result.error)throw result.error;
        }
        localStorage.setItem(key,new Date().toISOString());
    }
    window.trackRightInvoices={model,list,get,create,update,migrateBrowserInvoices};
}());

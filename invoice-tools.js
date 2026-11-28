(function(){
  function escHtml(v){return String(v==null?'':v).replace(/[&<>\"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]})}
  function money(v){return '₹'+Number(v||0).toLocaleString('en-IN')}
  function invoiceFor(id){return (window.__invoiceRows||[]).find(function(x){return x.booking_id===id})}
  function estimate(b){
    var nights=Math.max(1,Math.round((new Date(b.check_out+'T12:00:00')-new Date(b.check_in+'T12:00:00'))/86400000));
    var room=(b.booking_type==='entire_floor'||b.room_type==='Entire 1st Floor Package')?10500:nights*(b.room_type==='AC Private Room'?2000:1500);
    var items=[{description:(room===10500?'Entire 1st Floor Package':b.room_type+' × '+nights+' night(s)'),quantity:1,unit_price:room,amount:room}];
    if(Number(b.extra_person_charge)>0)items.push({description:'Additional-person charge',quantity:1,unit_price:Number(b.extra_person_charge),amount:Number(b.extra_person_charge)});
    if(b.food_choice&&b.food_choice!=='No meal selected'&&Number(b.meal_count)>0){var unit=/Non-veg/i.test(b.food_choice)?120:100;items.push({description:b.food_choice+' × '+b.meal_count,quantity:Number(b.meal_count),unit_price:unit,amount:unit*Number(b.meal_count)})}
    return items;
  }
  async function ensurePdf(){if(window.jspdf&&window.jspdf.jsPDF)return;await new Promise(function(resolve,reject){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';s.onload=resolve;s.onerror=reject;document.head.appendChild(s)})}
  window.createAranyaInvoice=async function(id){
    var b=(window.__rows||[]).find(function(x){return x.id===id});if(!b||b.status!=='confirmed'){alert('Confirm the booking before creating an invoice.');return}
    var items=estimate(b),suggested=items.reduce(function(n,x){return n+x.amount},0);
    var raw=prompt('Suggested amount is '+money(suggested)+'. Review it and enter the final approved invoice total:',String(suggested));if(raw===null)return;var total=Number(raw);if(!Number.isInteger(total)||total<=0){alert('Enter a valid amount in rupees.');return}
    var itemSum=items.reduce(function(n,x){return n+Number(x.amount||0)},0);if(total!==itemSum){items.push({description:'Approved adjustment',quantity:1,unit_price:total-itemSum,amount:total-itemSum})}var notes=prompt('Invoice notes (optional):','')||'';
    var result=await sb.rpc('admin_create_invoice',{p_booking_id:id,p_items:items,p_subtotal:total,p_tax_amount:0,p_due_date:null,p_notes:notes});
    if(result.error){alert(result.error.message);return}alert('Invoice '+result.data.invoice_number+' created.');await loadBookings();
  };
  async function aranyaWatermarkData(){
    return new Promise(function(resolve){var img=new Image();img.crossOrigin='anonymous';img.onload=function(){try{var cv=document.createElement('canvas');cv.width=900;cv.height=1273;var cx=cv.getContext('2d');cx.fillStyle='#f7f4ec';cx.fillRect(0,0,900,1273);cx.globalAlpha=.105;var scale=Math.max(900/img.width,1273/img.height),w=img.width*scale,h=img.height*scale;cx.drawImage(img,(900-w)/2,(1273-h)/2,w,h);resolve(cv.toDataURL('image/jpeg',.82))}catch(e){resolve(null)}};img.onerror=function(){resolve(null)};img.src='https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80'})}
  window.downloadAranyaInvoice=async function(id){
    var inv=(window.__invoiceRows||[]).find(function(x){return x.id===id}),b=(window.__rows||[]).find(function(x){return x.id===inv?.booking_id});if(!inv||!b){alert('Refresh the dashboard and try again.');return}
    try{await ensurePdf()}catch(e){alert('Could not load the PDF generator. Check your internet connection.');return}
    var doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),W=210,H=297;
    var bg=await aranyaWatermarkData();doc.setFillColor(248,246,239);doc.rect(0,0,W,H,'F');if(bg){try{doc.addImage(bg,'JPEG',0,0,W,H,undefined,'FAST')}catch(e){}}
    doc.setFillColor(16,37,27);doc.rect(0,0,W,48,'F');doc.setFillColor(205,151,83);doc.rect(0,47,W,1.4,'F');
    doc.setTextColor(245,240,228);doc.setFont('times','bold');doc.setFontSize(22);doc.text('ARANYA KORAPUT',15,20);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setCharSpace(1.3);doc.text('PREMIUM HOMESTAY  |  WHERE NATURE FEELS LIKE HOME',15,28);doc.setCharSpace(0);
    doc.setTextColor(208,169,111);doc.setFont('times','italic');doc.setFontSize(10);doc.text('A thoughtful stay in the heart of Koraput',15,38);
    doc.setTextColor(16,37,27);doc.setFont('times','bold');doc.setFontSize(23);doc.text('INVOICE',15,65);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(111,113,102);doc.text('PAYMENT STATEMENT',15,71);
    doc.setFillColor(255,254,249);doc.setDrawColor(224,216,199);doc.roundedRect(14,79,182,55,3,3,'FD');
    doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(111,113,102);doc.text('INVOICE NUMBER',21,89);doc.text('ISSUED ON',140,89);
    doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(16,37,27);doc.text(String(inv.invoice_number),21,97);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(new Date(inv.created_at).toLocaleDateString('en-IN'),140,97);
    doc.setDrawColor(231,225,213);doc.line(21,103,189,103);
    doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(111,113,102);doc.text('BILLED TO',21,111);doc.text('BOOKING REFERENCE',140,111);
    doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(32,43,34);doc.text(doc.splitTextToSize(String(b.guest_name||'Guest'),105),21,119);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(String(b.reference||'-'),140,119);
    doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(92,99,89);doc.text('Phone: '+String(b.phone||'-'),21,127);
    doc.setFillColor(255,254,249);doc.setDrawColor(224,216,199);doc.roundedRect(14,141,182,36,3,3,'FD');
    doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(111,113,102);doc.text('STAY DETAILS',21,151);
    doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(32,43,34);
    doc.text('Check-in',21,161);doc.text(String(b.check_in||'-'),45,161);doc.text('Check-out',102,161);doc.text(String(b.check_out||'-'),130,161);
    doc.text('Room / package: '+String(b.room_type||'-'),21,170);
    doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(111,113,102);doc.text('DESCRIPTION',21,191);doc.text('AMOUNT (INR)',189,191,{align:'right'});
    doc.setDrawColor(205,151,83);doc.setLineWidth(.45);doc.line(21,195,189,195);
    var y=204;var lines=Array.isArray(inv.items)?inv.items:[];doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(40,48,40);
    lines.forEach(function(x){var desc=doc.splitTextToSize(String(x.description||'Accommodation'),120);doc.text(desc,21,y);doc.text('₹ '+Number(x.amount||0).toLocaleString('en-IN'),189,y,{align:'right'});y+=Math.max(9,desc.length*5)+3});
    y+=3;doc.setDrawColor(220,214,201);doc.line(105,y,189,y);y+=9;
    function amountRow(label,value,bold,size){doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size||9);doc.setTextColor(bold?16:90,bold?37:96,bold?27:86);doc.text(label,128,y);doc.text('₹ '+Number(value||0).toLocaleString('en-IN'),189,y,{align:'right'});y+=7}
    amountRow('Subtotal',inv.subtotal,false,9);amountRow('Tax',inv.tax_amount,false,9);
    doc.setFillColor(16,37,27);doc.roundedRect(119,y-3,77,13,2,2,'F');doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(255,250,239);doc.text('TOTAL',125,y+5);doc.text('₹ '+Number(inv.total_amount).toLocaleString('en-IN'),190,y+5,{align:'right'});y+=18;
    amountRow('Amount received',inv.amount_paid,false,9);amountRow('BALANCE DUE',Number(inv.total_amount-inv.amount_paid),true,10);
    doc.setFillColor(238,232,217);doc.roundedRect(14,252,182,25,3,3,'F');doc.setFont('times','italic');doc.setFontSize(11);doc.setTextColor(16,37,27);doc.text('Thank you for choosing ARANYA KORAPUT.',21,262);doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(85,92,82);doc.text('Shree Gopal Building, near Bimal Bazar, Duruguda, Koraput, Odisha 764021',21,269);doc.text('+91 83207 27954  |  +91 97778 32762',21,273);
    doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(111,113,102);doc.text('Please retain this invoice for your records.',105,288,{align:'center'});
    doc.save(inv.invoice_number+'.pdf');
  };
  window.whatsappAranyaInvoice=function(id){var inv=(window.__invoiceRows||[]).find(function(x){return x.id===id}),b=(window.__rows||[]).find(function(x){return x.id===inv?.booking_id});if(!inv||!b)return;var msg='ARANYA KORAPUT | Invoice '+inv.invoice_number+'\nGuest: '+b.guest_name+'\nBooking: '+b.reference+'\nTotal: Rs '+inv.total_amount+'\nPaid: Rs '+inv.amount_paid+'\nBalance due: Rs '+(inv.total_amount-inv.amount_paid)+'\nThank you for choosing ARANYA KORAPUT.';window.open('https://wa.me/91'+String(b.phone).replace(/\D/g,'').slice(-10)+'?text='+encodeURIComponent(msg),'_blank','noopener')};
  window.recordAranyaPayment=async function(id){var inv=(window.__invoiceRows||[]).find(function(x){return x.id===id});if(!inv)return;var balance=inv.total_amount-inv.amount_paid;var amount=Number(prompt('Amount received (outstanding '+money(balance)+'):',String(balance)));if(!Number.isInteger(amount)||amount<=0)return;var method=prompt('Payment method (UPI / Cash / Bank transfer):','UPI');if(!method)return;var ref=prompt('UTR / transaction reference (optional):','')||null;var r=await sb.rpc('admin_record_invoice_payment',{p_invoice_id:id,p_amount:amount,p_payment_method:method,p_payment_reference:ref});if(r.error){alert(r.error.message);return}await loadBookings()};
  var originalLoad=window.loadBookings;
  async function loadQr(){if(window.QRCode)return;await new Promise(function(resolve,reject){var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';s.onload=resolve;s.onerror=reject;document.head.appendChild(s)})}
  function upiUri(inv){var p=new URLSearchParams({pa:'aranyapremium.koraput@axl',pn:'Gopal Kishan Mohanty',am:Number(inv.total_amount-inv.amount_paid).toFixed(2),cu:'INR',tn:'ARANYA '+inv.invoice_number});return 'upi://pay?'+p.toString()}
  async function renderInvoiceControls(){
    if(typeof sb==='undefined'||role==='customer')return;
    var rows=window.__rows||[],filter=document.querySelector('#filter')?.value||'all';
    var visible=filter==='all'?rows:rows.filter(function(x){return x.status===filter});
    var ids=rows.map(function(x){return x.id});window.__invoiceRows=[];
    if(ids.length){var result=await sb.from('invoices').select('*').in('booking_id',ids);if(result.error){console.error('Invoice lookup failed:',result.error);return}window.__invoiceRows=result.data||[]}
    var cards=document.querySelectorAll('#bookings article.booking');
    cards.forEach(function(card,i){
      var b=visible[i];if(!b)return;
      var actions=card.querySelector('.actions');if(!actions)return;
      var inv=invoiceFor(b.id);
      if(!inv){
        if(b.status==='confirmed'&&!actions.querySelector('[data-create-invoice]')){var create=document.createElement('button');create.textContent='Create invoice';create.setAttribute('data-create-invoice','1');create.onclick=function(){window.createAranyaInvoice(b.id)};actions.appendChild(create)}
        return;
      }
      if(card.querySelector('.aranya-invoice-panel'))return;
      var box=document.createElement('div');box.className='receipt aranya-invoice-panel';box.style.marginTop='12px';
      var due=Number(inv.total_amount-inv.amount_paid);
      box.innerHTML='<b>'+escHtml(inv.invoice_number)+'</b><br>Total: '+money(inv.total_amount)+' · Paid: '+money(inv.amount_paid)+' · Balance: '+money(due)+'<br>Payment status: '+escHtml(inv.payment_status);
      var controls=document.createElement('div');controls.className='actions';
      function addButton(label,fn){var button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=fn;controls.appendChild(button)}
      addButton('Download PDF',function(){window.downloadAranyaInvoice(inv.id)});
      addButton('WhatsApp invoice message',function(){window.whatsappAranyaInvoice(inv.id)});
      if(inv.payment_status!=='paid')addButton('Record payment',function(){window.recordAranyaPayment(inv.id)});
      if(due>0){
        var upi=document.createElement('div');upi.style.marginTop='10px';
        upi.innerHTML='<b>Direct UPI payment</b><br>Payee: Gopal Kishan Mohanty<br>UPI ID: aranyapremium.koraput@axl<br>Outstanding: '+money(due);
        var pay=document.createElement('a');pay.href=upiUri(inv);pay.textContent='Pay using UPI app';pay.style.cssText='display:inline-block;margin:10px 8px 0 0;padding:10px 14px;border-radius:24px;background:#10251b;color:white;text-decoration:none;font-size:12px;font-weight:600';
        var qr=document.createElement('button');qr.type='button';qr.textContent='Show QR code';qr.style.marginTop='10px';
        var holder=document.createElement('div');holder.style.marginTop='10px';
        qr.onclick=async function(){if(holder.childNodes.length){holder.innerHTML='';qr.textContent='Show QR code';return}try{await loadQr();new QRCode(holder,{text:upiUri(inv),width:180,height:180,correctLevel:QRCode.CorrectLevel.M});qr.textContent='Hide QR code'}catch(e){holder.textContent='QR could not load. Use the UPI ID above.'}};
        upi.appendChild(pay);upi.appendChild(qr);upi.appendChild(holder);
        var note=document.createElement('small');note.textContent='Verify the bank credit before recording payment. Opening or scanning the UPI link does not confirm payment.';note.style.display='block';note.style.marginTop='8px';upi.appendChild(note);box.appendChild(upi);
      }
      box.appendChild(controls);card.appendChild(box);
    });
  }
  window.renderAranyaInvoices=renderInvoiceControls;
  window.addEventListener('load',function(){setTimeout(function(){if(typeof window.renderAranyaInvoices==='function')window.renderAranyaInvoices()},1200)});
})();
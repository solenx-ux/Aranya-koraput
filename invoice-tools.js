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
    var inv=(window.__invoiceRows||[]).find(function(x){return x.id===id}),b=(window.__rows||[]).find(function(x){return x.id===inv?.booking_id});
    if(!inv||!b){alert('Refresh the dashboard and try again.');return}
    try{await ensurePdf()}catch(e){alert('Could not load the PDF generator. Check your internet connection.');return}
    var doc=new window.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
    var W=210,H=297,green=[16,37,27],deep=[24,58,41],gold=[196,143,72],ink=[35,43,36],muted=[100,109,99],cream=[247,245,238],white=[255,255,255];
    function line(x1,y1,x2,y2,color,width){doc.setDrawColor.apply(doc,color);doc.setLineWidth(width||.25);doc.line(x1,y1,x2,y2)}
    function text(t,x,y,size,color,bold){doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor.apply(doc,color);doc.text(String(t==null||t===''?'-':t),x,y)}
    function wrap(t,x,y,max,size,color,bold){doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor.apply(doc,color);var lines=doc.splitTextToSize(String(t==null||t===''?'-':t),max);doc.text(lines,x,y);return lines.length}
    function rounded(x,y,w,h,r,fill,stroke){doc.setFillColor.apply(doc,fill);doc.setDrawColor.apply(doc,stroke||fill);doc.roundedRect(x,y,w,h,r,r,'FD')}
    function loadPhoto(url){return new Promise(function(resolve){var im=new Image();im.crossOrigin='anonymous';im.onload=function(){try{var cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;var cx=cv.getContext('2d');cx.globalAlpha=.24;cx.drawImage(im,0,0,cv.width,cv.height);resolve(cv.toDataURL('image/jpeg',.82))}catch(e){resolve(null)}};im.onerror=function(){resolve(null)};im.src=url})}
    // Warm ivory paper with a restrained forest-and-mountain photo banner.
    doc.setFillColor.apply(doc,cream);doc.rect(0,0,W,H,'F');
    var scenic=await loadPhoto('https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1600&q=85');
    if(scenic){try{doc.addImage(scenic,'JPEG',0,0,W,70,undefined,'FAST')}catch(e){}}
    doc.setFillColor(16,37,27);doc.rect(0,0,W,70,'F');
    if(scenic){try{doc.saveGraphicsState();doc.setGState(new doc.GState({opacity:.30}));doc.addImage(scenic,'JPEG',0,0,W,70,undefined,'FAST');doc.restoreGraphicsState()}catch(e){}}
    doc.setFillColor.apply(doc,gold);doc.rect(14,15,2,33,'F');
    text('ARANYA KORAPUT',22,24,21,white,true);
    text('PREMIUM HOMESTAY  |  WHERE NATURE FEELS LIKE HOME',22,32,8,[232,224,207],true);
    text('DURUGUDA  ·  KORAPUT  ·  ODISHA',22,40,8,[232,224,207],false);
    doc.setFillColor.apply(doc,gold);doc.roundedRect(153,16,42,20,3,3,'F');
    text('INVOICE',174,28,11,white,true);
    // Booking identity and customer information.
    rounded(14,79,182,47,4,white,[228,224,212]);
    text('GUEST & BOOKING DETAILS',21,88,9,green,true);
    var left=[['Guest name',b.guest_name],['Phone number',b.phone],['Booking reference',b.reference],['Room / package',b.room_type]];
    var right=[['Check-in',b.check_in],['Check-out',b.check_out],['Guest composition',b.guest_type||((b.guest_count||'')+' guests')],['Total guest count',b.guest_count||b.guest_type]];
    left.forEach(function(v,i){text(v[0].toUpperCase(),21,97+i*6,6.5,muted,true);text(v[1],51,97+i*6,8,ink,false)});
    right.forEach(function(v,i){text(v[0].toUpperCase(),119,97+i*6,6.5,muted,true);text(v[1],151,97+i*6,8,ink,false)});
    // Enquiry preferences.
    rounded(14,132,182,35,4,[250,249,245],[228,224,212]);
    text('STAY PREFERENCES',21,141,9,green,true);
    text('Meal preference',21,150,7,muted,true);wrap(b.food_choice||'No meal selected',51,150,55,8,ink,false);
    text('Meal count',119,150,7,muted,true);text(b.meal_count||'Not specified',151,150,8,ink,false);
    text('Additional persons',21,159,7,muted,true);text(b.extra_person_count||0,51,159,8,ink,false);
    text('Extra-person charge',119,159,7,muted,true);text('Rs '+Number(b.extra_person_charge||0).toLocaleString('en-IN'),151,159,8,ink,false);
    // Invoice items.
    text('CHARGES & INVOICE SUMMARY',14,179,10,green,true);
    doc.setFillColor.apply(doc,deep);doc.roundedRect(14,184,182,10,2,2,'F');
    text('DESCRIPTION',20,190.5,7,white,true);text('AMOUNT (INR)',190,190.5,7,white,true);
    var y=202;(Array.isArray(inv.items)?inv.items:[]).forEach(function(item){var desc=doc.splitTextToSize(String(item.description||'Service'),125);text(desc[0],20,y,8,ink,false);text('Rs '+Number(item.amount||0).toLocaleString('en-IN'),190,y,8,ink,false);y+=Math.max(8,desc.length*4.5)});
    line(14,y,196,y,[218,214,202],.35);y+=9;
    [['Subtotal',inv.subtotal],['Tax',inv.tax_amount]].forEach(function(v){text(v[0],145,y,8,muted,false);text('Rs '+Number(v[1]||0).toLocaleString('en-IN'),190,y,8,ink,false);y+=7});
    rounded(127,y-1,69,17,3,[235,239,231],[220,226,215]);
    text('TOTAL',133,y+5,9,green,true);text('Rs '+Number(inv.total_amount).toLocaleString('en-IN'),190,y+5,10,green,true);y+=23;
    text('Amount paid: Rs '+Number(inv.amount_paid||0).toLocaleString('en-IN'),127,y,8,ink,true);y+=7;
    text('Balance due: Rs '+Number(inv.total_amount-inv.amount_paid).toLocaleString('en-IN'),127,y,8,[153,79,42],true);y+=8;
    // Notes and property details.
    var notes=String(b.notes||inv.notes||'None');text('GUEST NOTES / SPECIAL REQUESTS',14,y+3,7,green,true);wrap(notes,14,y+9,180,8,ink,false);
    doc.setFillColor.apply(doc,green);doc.rect(0,266,W,31,'F');
    text('THANK YOU FOR CHOOSING ARANYA KORAPUT',14,276,9,white,true);
    text('Shree Gopal Building, Highway Home Chai & Café, near Bimal Bazar, Duruguda, Koraput, Odisha 764021',14,283,6.7,[235,231,218],false);
    text('Call: +91 83207 27954  |  +91 97778 32762',14,289,7,[235,231,218],false);
    text('Invoice '+inv.invoice_number+'  ·  Issued '+new Date(inv.created_at).toLocaleDateString('en-IN'),196,289,6,[235,231,218],false);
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
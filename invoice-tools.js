(function(){
  function escHtml(v){return String(v==null?'':v).replace(/[&<>\"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]})}
  function money(v){return '₹'+Number(v||0).toLocaleString('en-IN')}
  function invoiceFor(id){return (window.__invoiceRows||[]).find(function(x){return x.booking_id===id})}
  function estimate(b){
    var nights=Math.max(1,Math.round((new Date(b.check_out+'T12:00:00')-new Date(b.check_in+'T12:00:00'))/86400000));
    var isFloor=b.room_type==='Entire 1st Floor Package';
    var isAllSix=b.room_type==='All 6 Private Rooms Package';
    var ac=Number(b.ac_room_count||0),non=Number(b.non_ac_room_count||0);
    if(!ac&&!non){if(b.room_type==='AC Private Room')ac=Math.max(1,Number(b.room_count||1));else if(b.room_type==='Non-AC Private Room')non=Math.max(1,Number(b.room_count||1))}
    var room=isFloor?10500:isAllSix?15500:nights*(ac*2000+non*1500);
    var desc=isFloor?'Entire 1st Floor Package (room-only)':isAllSix?'All 6 Private Rooms Package (room-only)':(ac+' AC + '+non+' Non-AC room(s) × '+nights+' night(s)');
    var items=[{description:desc,quantity:1,unit_price:room,amount:room}];
    if(Number(b.extra_person_charge)>0)items.push({description:'Additional-person charge',quantity:1,unit_price:Number(b.extra_person_charge),amount:Number(b.extra_person_charge)});
    if(b.food_choice&&b.food_choice!=='No meal selected'&&Number(b.meal_count)>0){
      var unit=/Non-veg/i.test(b.food_choice)?160:120;
      items.push({description:b.food_choice+' × '+b.meal_count+' plate(s)',quantity:Number(b.meal_count),unit_price:unit,amount:unit*Number(b.meal_count)});
    }
    if(Number(b.breakfast_count)>0)items.push({description:'Breakfast (Puri, Upma and Ghughuni) × '+b.breakfast_count+' plate(s)',quantity:Number(b.breakfast_count),unit_price:50,amount:50*Number(b.breakfast_count)});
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
    var W=210,H=297,green=[13,43,31],deep=[19,58,42],gold=[190,145,73],paleGold=[235,216,174],ink=[37,46,39],muted=[101,111,102],cream=[248,247,240],white=[255,255,255];
    function fill(c){doc.setFillColor.apply(doc,c)} function stroke(c){doc.setDrawColor.apply(doc,c)}
    function tx(t,x,y,size,c,bold,align){doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor.apply(doc,c);doc.text(String(t==null||t===''?'-':t),x,y,{align:align||'left'})}
    function wrapped(t,x,y,w,size,c,bold){doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor.apply(doc,c);var a=doc.splitTextToSize(String(t==null||t===''?'-':t),w);doc.text(a,x,y);return a.length}
    function card(x,y,w,h){fill(white);stroke([226,222,209]);doc.setLineWidth(.3);doc.roundedRect(x,y,w,h,3,3,'FD')}
    function rule(y){stroke([221,214,195]);doc.setLineWidth(.35);doc.line(14,y,196,y)}
    function val(v){return v===undefined||v===null||v===''?'-':String(v)}
    function loadPhoto(url){return new Promise(function(resolve){var im=new Image();im.crossOrigin='anonymous';im.onload=function(){try{var cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;var cx=cv.getContext('2d');cx.globalAlpha=.34;cx.drawImage(im,0,0,cv.width,cv.height);resolve(cv.toDataURL('image/jpeg',.82))}catch(e){resolve(null)}};im.onerror=function(){resolve(null)};im.src=url})}
    fill(cream);doc.rect(0,0,W,H,'F');
    // Premium forest banner with a subtle scenic photograph beneath a deep-green overlay.
    var scenic=await loadPhoto('https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1600&q=85');
    fill(green);doc.rect(0,0,W,66,'F');
    if(scenic){try{doc.addImage(scenic,'JPEG',0,0,W,66,undefined,'FAST');fill(green);doc.setGState(new doc.GState({opacity:.58}));doc.rect(0,0,W,66,'F');doc.setGState(new doc.GState({opacity:1}))}catch(e){}}
    fill(gold);doc.rect(14,14,2,39,'F');
    tx('ARANYA KORAPUT',22,25,21,white,true);
    tx('PREMIUM HOMESTAY  |  WHERE NATURE FEELS LIKE HOME',22,33,7.5,paleGold,true);
    tx('DURUGUDA  ·  KORAPUT  ·  ODISHA',22,41,7,white,false);
    // Full, readable invoice identifier in its own gold-outline panel.
    stroke(gold);doc.setLineWidth(.7);doc.roundedRect(22,48,166,11,2,2,'S');
    tx('INVOICE  '+inv.invoice_number,105,55.2,9.2,white,true,'center');
    // Guest and booking details, two aligned columns.
    card(14,73,182,55);fill(green);doc.roundedRect(14,73,182,10,3,3,'F');doc.rect(14,80,182,3,'F');
    tx('GUEST & BOOKING DETAILS',21,80,8.5,paleGold,true);
    var left=[['GUEST NAME',b.guest_name],['PHONE NUMBER',b.phone],['BOOKING REFERENCE',b.reference],['ROOM / PACKAGE',b.room_type]];
    var right=[['CHECK-IN',b.check_in],['CHECK-OUT',b.check_out],['GUEST COMPOSITION',b.guest_type||b.guest_count],['TOTAL GUEST COUNT',b.guest_count||b.guest_type]];
    left.forEach(function(v,i){var yy=92+i*7.5;tx(v[0],21,yy,6.1,muted,true);wrapped(val(v[1]),54,yy,55,7.3,ink,false)});
    right.forEach(function(v,i){var yy=92+i*7.5;tx(v[0],116,yy,6.1,muted,true);wrapped(val(v[1]),153,yy,37,7.1,ink,false)});
    // Enquiry details and preferences.
    card(14,134,182,43);fill(green);doc.roundedRect(14,134,182,10,3,3,'F');doc.rect(14,141,182,3,'F');
    tx('STAY PREFERENCES & ENQUIRY',21,141,8.5,paleGold,true);
    tx('MEAL PREFERENCE',21,152,6.2,muted,true);wrapped(b.food_choice||'No meal selected',55,152,55,7.2,ink,false);
    tx('MEAL COUNT',119,152,6.2,muted,true);wrapped(val(b.meal_count||'Not specified'),153,152,37,7.2,ink,false);
    tx('ADDITIONAL PERSONS',21,162,6.2,muted,true);tx(val(b.extra_person_count||0),55,162,7.2,ink,false);
    tx('EXTRA-PERSON CHARGE',119,162,6.2,muted,true);tx('Rs '+Number(b.extra_person_charge||0).toLocaleString('en-IN'),153,162,7.2,ink,false);
    tx('ENQUIRY NOTES / SPECIAL REQUESTS',21,171,6.2,muted,true);wrapped(b.notes||inv.notes||'None',80,171,108,7.1,ink,false);
    // Charges table with fixed left/right columns so nothing clips at the page edge.
    tx('CHARGES & INVOICE SUMMARY',14,183,9.5,green,true);
    fill(green);doc.roundedRect(14,188,182,11,2,2,'F');
    tx('DESCRIPTION',20,195.2,7,paleGold,true);tx('AMOUNT (INR)',190,195.2,7,paleGold,true,'right');
    var y=207,items=Array.isArray(inv.items)?inv.items:[];
    items.forEach(function(item){var lines=doc.splitTextToSize(String(item.description||'Service'),118);doc.setFont('helvetica','normal');doc.setFontSize(7.7);doc.setTextColor.apply(doc,ink);doc.text(lines,20,y);tx(Number(item.amount||0).toLocaleString('en-IN'),190,y,7.7,ink,false,'right');y+=Math.max(7,lines.length*4.2)});
    y+=2;rule(y);y+=8;
    tx('Subtotal',143,y,7.5,muted,false);tx('Rs '+Number(inv.subtotal||0).toLocaleString('en-IN'),190,y,7.5,ink,false,'right');y+=6.5;
    tx('Tax',143,y,7.5,muted,false);tx('Rs '+Number(inv.tax_amount||0).toLocaleString('en-IN'),190,y,7.5,ink,false,'right');y+=9;
    // Strong, aligned total panel.
    fill([237,239,229]);stroke(gold);doc.setLineWidth(.65);doc.roundedRect(124,y-5,72,17,2.5,2.5,'FD');
    tx('TOTAL',130,y+5.5,8.5,green,true);tx('Rs '+Number(inv.total_amount||0).toLocaleString('en-IN'),190,y+5.5,9.2,green,true,'right');y+=20;
    tx('AMOUNT PAID',130,y,7.1,muted,true);tx('Rs '+Number(inv.amount_paid||0).toLocaleString('en-IN'),190,y,7.4,ink,true,'right');y+=6;
    tx('BALANCE DUE',130,y,7.1,[143,78,42],true);tx('Rs '+Number(inv.total_amount-inv.amount_paid).toLocaleString('en-IN'),190,y,8,[143,78,42],true,'right');
    // Fixed full-width footer; invoice number is not squeezed into the corner.
    fill(green);doc.rect(0,280,W,17,'F');fill(gold);doc.rect(14,280,28,1.2,'F');
    tx('THANK YOU FOR CHOOSING ARANYA KORAPUT',14,286,8,white,true);
    tx('Shree Gopal Building, near Bimal Bazar, Duruguda, Koraput, Odisha 764021',14,291,5.8,paleGold,false);
    tx('Call: +91 83207 27954  |  +91 99377 23952',14,295,5.8,paleGold,false);
    tx(inv.invoice_number+'  ·  Issued '+new Date(inv.created_at).toLocaleDateString('en-IN'),196,298,5.2,white,false,'right');
    doc.save(inv.invoice_number+'.pdf');
  };
  window.whatsappAranyaInvoice=function(id){
    var inv=(window.__invoiceRows||[]).find(function(x){return x.id===id});
    var b=(window.__rows||[]).find(function(x){return x.id===inv?.booking_id});
    if(!inv||!b){alert('Refresh the owner dashboard and try again.');return}
    var total=Number(inv.total_amount||0),paid=Number(inv.amount_paid||0),due=Math.max(0,total-paid);
    var advance=Math.ceil(total*.4);
    var collect=paid<advance?Math.max(0,Math.min(due,advance-paid)):due;
    var roomLabel=b.room_type==='Mixed Private Rooms'
      ?Number(b.ac_room_count||0)+' AC + '+Number(b.non_ac_room_count||0)+' Non-AC room(s)'
      :b.room_type;
    var mealLabel=b.food_choice&&b.food_choice!=='No meal selected'
      ?b.food_choice+' · '+Number(b.meal_count||0)+' plate(s)'
      :'Not selected';
    var breakfast=Number(b.breakfast_count||0);
    var itemLines=(Array.isArray(inv.items)?inv.items:[]).map(function(item){
      return '• '+String(item.description||'Service')+': '+money(item.amount);
    });
    var lines=[
      '🌿 *ARANYA KORAPUT | BOOKING INVOICE*',
      '',
      '👤 Guest: *'+b.guest_name+'*',
      '📞 Phone: '+b.phone,
      '🧾 Invoice: '+inv.invoice_number,
      '🔖 Booking reference: '+b.reference,
      '🏡 Room / package: '+b.room_type,
      '🛏 Room selection: '+roomLabel,
      '📅 Stay: '+b.check_in+' to '+b.check_out,
      '👥 Guests: '+(b.guest_count||b.guest_type||'To be confirmed'),
      '➕ Additional persons: '+Number(b.extra_person_count||0)+' · '+money(b.extra_person_charge),
      '',
      '🍽 FOOD & SERVICES',
      'Meal: '+mealLabel,
      'Breakfast: '+(breakfast?breakfast+' plate(s) · Puri, Upma & Ghughuni':'Not requested'),
      'Special requests: '+(b.notes||'None'),
      '',
      '🧾 INVOICE ITEMS',
      itemLines.join('\\n'),
      '',
      '💰 Total: *'+money(total)+'*',
      'Paid: '+money(paid),
      'Balance due: *'+money(due)+'*',
      '40% advance required: '+money(advance),
      'Pay now: *'+money(collect)+'*',
      'Balance after this payment: '+money(Math.max(0,due-collect)),
      '',
      '📲 Pay using any UPI app:',
      'Payee: Gopal Kishan Mohanty',
      'UPI ID: aranyapremium.koraput@axl',
      '40% advance payment: '+money(Math.min(due,Math.max(0,advance-paid))),
      'Advance payment link: '+(function(){var p=new URLSearchParams({pa:'aranyapremium.koraput@axl',pn:'Gopal Kishan Mohanty',am:Math.min(due,Math.max(0,advance-paid)).toFixed(2),cu:'INR',tn:'ARANYA '+inv.invoice_number+' advance'});return 'upi://pay?'+p.toString()})(),
      'Full outstanding payment: '+money(due),
      'Full payment link: '+(function(){var p=new URLSearchParams({pa:'aranyapremium.koraput@axl',pn:'Gopal Kishan Mohanty',am:due.toFixed(2),cu:'INR',tn:'ARANYA '+inv.invoice_number+' full'});return 'upi://pay?'+p.toString()})(),
      'Payment is marked received only after the property verifies the bank credit.',
      '',
      '📄 View and download your invoice PDF from the customer dashboard:',
      'https://www.aranyakoraput.in/admin.html',
      'Sign in using the customer account linked to this booking.',
      '',
      '🙏 Thank you for choosing *ARANYA KORAPUT* 🌳',
      '_Where Nature Feels Like Home_'
    ].filter(Boolean);
    var msg=lines.join('\n');
    var phone=String(b.phone||'').replace(/\D/g,'').slice(-10);
    if(phone.length!==10){alert('This booking does not have a valid 10-digit mobile number.');return}
    window.open('https://wa.me/91'+phone+'?text='+encodeURIComponent(msg),'_blank','noopener');
  };
  window.recordAranyaPartialPaymentAndReserve=async function(id){
    var inv=(window.__invoiceRows||[]).find(function(x){return x.id===id});if(!inv)return;
    var due=Math.max(0,Number(inv.total_amount)-Number(inv.amount_paid));
    if(due<=1){alert('There is no outstanding balance for a partial payment.');return}
    var amount=Number(prompt('Enter the partial amount actually received. Outstanding balance: '+money(due),String(Math.min(due-1,Math.ceil(Number(inv.total_amount)*.4)))));
    if(!Number.isInteger(amount)||amount<=0)return;
    if(amount>=due){alert('For a full payment, use Mark fully paid.');return}
    if(!confirm('Record '+money(amount)+' as partially paid and confirm the room reservation? The remaining due will be '+money(due-amount)+'. The reservation will be checked for availability.'))return;
    var method=prompt('Payment method (UPI / Cash / Bank transfer):','UPI');if(!method)return;
    var ref=prompt('UTR / transaction reference (optional):','')||null;
    var result=await sb.rpc('admin_record_partial_payment_and_confirm',{p_invoice_id:id,p_amount:amount,p_payment_method:method,p_payment_reference:ref});
    if(result.error){alert('Payment and reservation were not saved: '+result.error.message);return}
    alert('Partial payment recorded. Booking confirmed and room reservation secured. Remaining balance: '+money(due-amount)+'.');
    await loadBookings();
    if(typeof window.loadAvailabilityCalendar==='function')await window.loadAvailabilityCalendar();
  };
  window.markAranyaInvoiceFullyPaid=async function(id){
    var inv=(window.__invoiceRows||[]).find(function(x){return x.id===id});if(!inv)return;
    var due=Math.max(0,Number(inv.total_amount)-Number(inv.amount_paid));if(due<=0){alert('This invoice is already fully paid.');return}
    if(!confirm('Record the full remaining balance of '+money(due)+' and mark this invoice as fully paid? Continue only if the money has reached your bank account.'))return;
    var method=prompt('Payment method (UPI / Cash / Bank transfer):','UPI');if(!method)return;
    var ref=prompt('UTR / transaction reference (optional):','')||null;
    var result=await sb.rpc('admin_record_invoice_payment',{p_invoice_id:id,p_amount:due,p_payment_method:method,p_payment_reference:ref});
    if(result.error){alert(result.error.message);return}
    alert('Full outstanding balance recorded. Invoice is now fully paid.');
    await loadBookings();
  };
  window.recordAranyaPayment=async function(id){var inv=(window.__invoiceRows||[]).find(function(x){return x.id===id});if(!inv)return;var balance=inv.total_amount-inv.amount_paid;var amount=Number(prompt('Amount received (outstanding '+money(balance)+'):',String(balance)));if(!Number.isInteger(amount)||amount<=0)return;var method=prompt('Payment method (UPI / Cash / Bank transfer):','UPI');if(!method)return;var ref=prompt('UTR / transaction reference (optional):','')||null;var r=await sb.rpc('admin_record_invoice_payment',{p_invoice_id:id,p_amount:amount,p_payment_method:method,p_payment_reference:ref});if(r.error){alert(r.error.message);return}await loadBookings()};
  var originalLoad=window.loadBookings;
  async function loadQr(){if(window.QRCode)return;await new Promise(function(resolve,reject){var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';s.onload=resolve;s.onerror=reject;document.head.appendChild(s)})}
  function paymentToCollect(inv,b){
    var due=Math.max(0,Number(inv.total_amount)-Number(inv.amount_paid));
    var advance=Math.ceil(Number(inv.total_amount)*.4);
    return Number(inv.amount_paid)<advance?Math.min(due,advance-Number(inv.amount_paid)):due;
  }
  function upiUri(inv,b){
    var amount=paymentToCollect(inv,b);
    var p=new URLSearchParams({pa:'aranyapremium.koraput@axl',pn:'Gopal Kishan Mohanty',am:amount.toFixed(2),cu:'INR',tn:'ARANYA '+inv.invoice_number});
    return 'upi://pay?'+p.toString();
  }
  async function renderInvoiceControls(){
    if(typeof sb==='undefined')return;
    var rows=window.__rows||[];
    var filter=document.querySelector('#filter')?.value||'all';
    var visible=filter==='all'?rows:rows.filter(function(x){return x.status===filter});
    var cards=document.querySelectorAll('#bookings article.booking');
    var currentRole=(typeof role!=='undefined'?role:'guest');

    // Keep the owner invoice action available even if invoice SELECT fails.
    if(currentRole==='owner'){
      cards.forEach(function(card,i){
        var booking=visible[i];
        if(!booking||booking.status!=='confirmed')return;
        var actions=card.querySelector('.actions');
        if(!actions||actions.querySelector('[data-create-invoice]'))return;
        var create=document.createElement('button');
        create.type='button';
        create.textContent='Create invoice';
        create.setAttribute('data-create-invoice','1');
        create.onclick=function(){window.createAranyaInvoice(booking.id)};
        actions.appendChild(create);
      });
    }

    var ids=rows.map(function(x){return x.id});
    window.__invoiceRows=[];
    if(ids.length){
      try{
        var result=await sb.from('invoices').select('*').in('booking_id',ids);
        if(result.error)throw result.error;
        window.__invoiceRows=result.data||[];
      }catch(error){
        console.error('Invoice lookup failed:',error);
        cards.forEach(function(card){
          if(card.querySelector('.aranya-invoice-error'))return;
          var note=document.createElement('div');
          note.className='receipt aranya-invoice-error';
          note.style.marginTop='12px';
          note.textContent='Invoice details could not be loaded. Please refresh or contact the property owner.';
          card.appendChild(note);
        });
        return;
      }
    }

    cards=document.querySelectorAll('#bookings article.booking');
    if(currentRole==='customer'){
      cards.forEach(function(card,i){
        var booking=visible[i];
        if(!booking||card.querySelector('.aranya-invoice-panel'))return;
        var invoice=invoiceFor(booking.id);
        var box=document.createElement('div');
        box.className='receipt aranya-invoice-panel';
        box.style.marginTop='14px';
        if(!invoice){
          var waiting=booking.status==='confirmed';
          box.innerHTML='<b>'+(waiting?'Booking confirmed · Invoice pending':'Booking enquiry received')+'</b><div style="display:grid;gap:7px;margin:12px 0;font-size:12px"><div>✓ Enquiry received</div><div>'+(waiting?'✓':'○')+' Owner confirmation</div><div>○ Invoice and payment details</div><div>○ Payment verification</div><div>○ Booking completed</div></div><div style="border-top:1px solid #ded7c8;padding-top:10px">'+(waiting?'The owner needs to issue your invoice before payment and PDF download become available.':'Your enquiry is awaiting owner confirmation. Payment is not due until the booking is confirmed and an invoice is issued.')+'</div>';
          var request=document.createElement('a');
          var requestText='Hello ARANYA KORAPUT, please '+(waiting?'prepare the invoice and payment details':'update me on my booking enquiry')+' for booking '+booking.reference+'. Guest: '+booking.guest_name+'. Stay: '+booking.check_in+' to '+booking.check_out+'.';
          request.href='https://wa.me/918320727954?text='+encodeURIComponent(requestText);
          request.target='_blank';request.rel='noopener';request.textContent=waiting?'Request invoice & payment details on WhatsApp':'Contact ARANYA about this booking';
          request.style.cssText='display:inline-block;margin-top:12px;padding:11px 15px;border-radius:24px;background:#10251b;color:white;text-decoration:none;font-size:12px;font-weight:700';
          box.appendChild(request);
          card.appendChild(box);
          return;
        }
        var due=Math.max(0,Number(invoice.total_amount||0)-Number(invoice.amount_paid||0));
        box.innerHTML='<b>Invoice '+escHtml(invoice.invoice_number)+'</b><br>Total: '+money(invoice.total_amount)+' · Paid: '+money(invoice.amount_paid)+' · Balance: '+money(due)+'<br>Payment status: <b>'+escHtml(invoice.payment_status)+'</b>';
        var actions=document.createElement('div');actions.className='actions';
        var download=document.createElement('button');download.type='button';download.textContent='Download invoice PDF';download.onclick=function(){window.downloadAranyaInvoice(invoice.id)};actions.appendChild(download);
        box.appendChild(actions);
        if(due>0){
          var advance=Math.ceil(Number(invoice.total_amount)*.4);
          var amount=Number(invoice.amount_paid)<advance?Math.min(due,advance-Number(invoice.amount_paid)):due;
          var params=new URLSearchParams({pa:'aranyapremium.koraput@axl',pn:'Gopal Kishan Mohanty',am:amount.toFixed(2),cu:'INR',tn:'ARANYA '+invoice.invoice_number});
          var query=params.toString(),generic='upi://pay?'+query;
          var pay=document.createElement('div');pay.style.marginTop='14px';
          var paymentLabel=Number(invoice.amount_paid)<advance?'40% advance of total payment':'Remaining balance';
          pay.innerHTML='<b>UPI payment</b><br><span style="font-size:12px;font-weight:700;color:#1d4936">'+paymentLabel+'</span><br>Amount to pay: <b>'+money(amount)+'</b><br><span style="font-size:11px">Payee: Gopal Kishan Mohanty · UPI ID: aranyapremium.koraput@axl</span>';
          var payActions=document.createElement('div');payActions.className='actions';
          function payLink(label,href){var link=document.createElement('a');link.href=href;link.textContent=label;link.style.cssText='display:inline-block;margin:6px 7px 0 0;padding:10px 14px;border-radius:24px;background:#10251b;color:white;text-decoration:none;font-size:12px;font-weight:600';payActions.appendChild(link)}
          payLink('Choose UPI app',generic);payLink('Google Pay','tez://upi/pay?'+query);payLink('PhonePe','phonepe://pay?'+query);payLink('Paytm','paytmmp://pay?'+query);
          var qrBtn=document.createElement('button');qrBtn.type='button';qrBtn.textContent='Show payment QR';qrBtn.style.marginTop='8px';
          var qrHolder=document.createElement('div');qrHolder.style.cssText='margin-top:12px;background:white;padding:12px;display:inline-block;border-radius:8px';
          qrBtn.onclick=async function(){if(qrHolder.childNodes.length){qrHolder.innerHTML='';qrBtn.textContent='Show payment QR';return}try{await loadQr();new QRCode(qrHolder,{text:generic,width:190,height:190,correctLevel:QRCode.CorrectLevel.M});qrBtn.textContent='Hide payment QR'}catch(e){qrHolder.textContent='QR could not load. Please use a UPI app.'}};
          pay.appendChild(payActions);pay.appendChild(qrBtn);pay.appendChild(qrHolder);
          var note=document.createElement('small');note.textContent='Payment status changes only after the property verifies the bank credit.';note.style.cssText='display:block;margin-top:9px;line-height:1.5';pay.appendChild(note);box.appendChild(pay);
        }else{
          var paidNote=document.createElement('p');paidNote.textContent='Your invoice is fully paid. You can download the PDF above.';box.appendChild(paidNote);
        }
        card.appendChild(box);
      });
      return;
    }

    if(currentRole!=='owner')return;
    cards.forEach(function(card,i){
      var booking=visible[i];if(!booking)return;
      var invoice=invoiceFor(booking.id);
      if(!invoice)return;
      var createAction=card.querySelector('[data-create-invoice]');if(createAction)createAction.remove();
      if(card.querySelector('.aranya-invoice-panel'))return;
      var box=document.createElement('div');box.className='receipt aranya-invoice-panel';box.style.marginTop='12px';
      var due=Math.max(0,Number(invoice.total_amount)-Number(invoice.amount_paid));
      box.innerHTML='<b>'+escHtml(invoice.invoice_number)+'</b><br>Total: '+money(invoice.total_amount)+' · Paid: '+money(invoice.amount_paid)+' · Balance: '+money(due)+'<br>Payment status: '+escHtml(invoice.payment_status);
      var controls=document.createElement('div');controls.className='actions';
      function addButton(label,fn){var button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=fn;controls.appendChild(button)}
      addButton('Download PDF',function(){window.downloadAranyaInvoice(invoice.id)});
      addButton('WhatsApp invoice message',function(){window.whatsappAranyaInvoice(invoice.id)});
      if(invoice.payment_status!=='paid'){
        addButton('Record payment',function(){window.recordAranyaPayment(invoice.id)});
        addButton('Partially paid & reserve room',function(){window.recordAranyaPartialPaymentAndReserve(invoice.id)});
        addButton('Mark fully paid',function(){window.markAranyaInvoiceFullyPaid(invoice.id)});
      }
      if(due>0){
        var upi=document.createElement('div');upi.style.marginTop='10px';
        var collectNow=paymentToCollect(invoice,booking),advanceRequired=Math.ceil(Number(invoice.total_amount)*.4);
        upi.innerHTML='<b>Direct UPI payment</b><br>Payee: Gopal Kishan Mohanty<br>UPI ID: aranyapremium.koraput@axl<br>40% advance required: '+money(advanceRequired)+'<br>Pay now: '+money(collectNow)+'<br>Balance after payment: '+money(Math.max(0,due-collectNow));
        var pay=document.createElement('a');pay.href=upiUri(invoice,booking);pay.textContent='Pay '+money(collectNow)+' using UPI';pay.style.cssText='display:inline-block;margin:10px 8px 0 0;padding:10px 14px;border-radius:24px;background:#10251b;color:white;text-decoration:none;font-size:12px;font-weight:600';
        var qr=document.createElement('button');qr.type='button';qr.textContent='Show QR code';qr.style.marginTop='10px';var holder=document.createElement('div');holder.style.marginTop='10px';
        qr.onclick=async function(){if(holder.childNodes.length){holder.innerHTML='';qr.textContent='Show QR code';return}try{await loadQr();new QRCode(holder,{text:upiUri(invoice,booking),width:180,height:180,correctLevel:QRCode.CorrectLevel.M});qr.textContent='Hide QR code'}catch(e){holder.textContent='QR could not load. Use the UPI ID above.'}};
        upi.appendChild(pay);
        var appLinks=document.createElement('div');appLinks.className='actions';
        function appLink(label,href){var a=document.createElement('a');a.href=href;a.textContent=label;a.style.cssText='display:inline-block;margin:6px 7px 0 0;padding:9px 13px;border-radius:22px;background:#10251b;color:white;text-decoration:none;font-size:11px;font-weight:700';appLinks.appendChild(a)}
        var ownerQuery=new URLSearchParams({pa:'aranyapremium.koraput@axl',pn:'Gopal Kishan Mohanty',am:collectNow.toFixed(2),cu:'INR',tn:'ARANYA '+invoice.invoice_number}).toString();
        appLink('Choose UPI app','upi://pay?'+ownerQuery);appLink('Google Pay','tez://upi/pay?'+ownerQuery);appLink('PhonePe','phonepe://pay?'+ownerQuery);appLink('Paytm','paytmmp://pay?'+ownerQuery);
        upi.appendChild(appLinks);upi.appendChild(qr);upi.appendChild(holder);
        var note=document.createElement('small');note.textContent='Verify the bank credit before recording payment. Opening or scanning the UPI link does not confirm payment.';note.style.display='block';note.style.marginTop='8px';upi.appendChild(note);box.appendChild(upi);
      }
      box.appendChild(controls);card.appendChild(box);
    });
  }
  window.renderAranyaInvoices=renderInvoiceControls;
  window.addEventListener('load',function(){setTimeout(function(){if(typeof window.renderAranyaInvoices==='function')window.renderAranyaInvoices()},1200)});
})();
const renderCanvas=smallCanvas(W,H);
function renderCard(deck,card,target=renderCanvas){
 const st=cardRenderState(deck,card),old={g,art,renderValues,renderFlags,renderOrnament};
 try{g=target.getContext('2d');art=st.art;renderValues=st.values;renderFlags=st.flags;renderOrnament=st.ornament;draw();return target}finally{({g,art,renderValues,renderFlags,renderOrnament}=old)}
}
function thumbnail(deck,card){renderCard(deck,card);const thumb=smallCanvas(180,252);thumb.getContext('2d').drawImage(renderCanvas,0,0,180,252);return thumb.toDataURL('image/png')}

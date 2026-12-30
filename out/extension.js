"use strict";var se=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(n){throw e=0,n}};var ni=se((Hb,Hs)=>{"use strict";async function yu(t,e){try{return await e(await t.authHeaders())}catch(n){if(n.status!==401||!t.retry401)throw n}try{return await e(await t.authHeaders({retry:!0}))}catch(n){throw n.status===401?Object.assign(new Error("Epicor rejected the Entra token (HTTP 401) \u2014 run EFx: Sign In."),{code:"login-required",status:401}):n}}Hs.exports={withAuthRetry:yu}});var Wr=se((Vb,Vs)=>{"use strict";var bu="int:";function wu(t){let e=String(t),n="",r=0,o=0;for(;o<e.length;){let i=e[o];if(i==='"'){for(o++;o<e.length&&e[o]!=='"';o++)e[o]==="\\"&&o++;o++;continue}if(i==="-"||i>="0"&&i<="9"){let s=o;for(o++;o<e.length&&/[0-9.eE+-]/.test(e[o]);)o++;let a=e.slice(s,o);/^-?\d{16,}$/.test(a)&&(n+=`${e.slice(r,s)}"\\u0001int:${a}"`,r=o);continue}o++}return JSON.parse(n+e.slice(r))}function vu(t){return JSON.stringify(t).replace(/"\\u0001int:(-?\d+)"/g,"$1")}Vs.exports={parse:wu,stringify:vu,MARK:bu}});var sr=se(ht=>{"use strict";var Eu=ht&&ht.__createBinding||(Object.create?(function(t,e,n,r){r===void 0&&(r=n);var o=Object.getOwnPropertyDescriptor(e,n);(!o||("get"in o?!e.__esModule:o.writable||o.configurable))&&(o={enumerable:!0,get:function(){return e[n]}}),Object.defineProperty(t,r,o)}):(function(t,e,n,r){r===void 0&&(r=n),t[r]=e[n]})),xu=ht&&ht.__setModuleDefault||(Object.create?(function(t,e){Object.defineProperty(t,"default",{enumerable:!0,value:e})}):function(t,e){t.default=e}),Ys=ht&&ht.__importStar||(function(){var t=function(e){return t=Object.getOwnPropertyNames||function(n){var r=[];for(var o in n)Object.prototype.hasOwnProperty.call(n,o)&&(r[r.length]=o);return r},t(e)};return function(e){if(e&&e.__esModule)return e;var n={};if(e!=null)for(var r=t(e),o=0;o<r.length;o++)r[o]!=="default"&&Eu(n,e,r[o]);return xu(n,e),n}})();Object.defineProperty(ht,"__esModule",{value:!0});ht.EpicorClient=void 0;var zs=Ys(require("https")),Ks=Ys(require("http")),{withAuthRetry:Du}=ni(),Gs=Wr(),ri=class t{constructor(e){this.config=e}_send(e){return Du(this.config,n=>e({"Content-Type":"application/json",...n}))}getDesignerUrl(e){return`${this.config.serverUrl.replace(/\/$/,"")}/api/v2/odata/${this.config.company}/Ice.LIB.EfxLibraryDesignerSvc/${e}`}getEfxUrl(e,n,r,o=!1){let i=this.config.serverUrl.replace(/\/$/,""),s=r||this.config.company;return o?`${i}/api/v2/efx/staging/${s}/${e}/${n}`:`${i}/api/v2/efx/${s}/${e}/${n}`}async request(e,n){let r=await this.requestRaw(e,typeof n=="string"?n:JSON.stringify(n));try{return r?JSON.parse(r):{}}catch{return r}}async requestGet(e){return this._send(n=>this._requestGetWith(e,n))}_requestGetWith(e,n){return new Promise((r,o)=>{let i=new URL(e),s=i.protocol==="https:",a=s?zs:Ks,c={hostname:i.hostname,port:i.port||(s?443:80),path:i.pathname+i.search,method:"GET",headers:n,rejectUnauthorized:!1},l=a.request(c,u=>{let p="";u.on("data",y=>{p+=y}),u.on("end",()=>{if(u.statusCode&&u.statusCode>=200&&u.statusCode<300)try{r(p?JSON.parse(p):{})}catch{r(p)}else{let y=`HTTP ${u.statusCode}`;try{let A=JSON.parse(p);y=A.ErrorMessage||A.error?.message||JSON.stringify(A,null,2)}catch{y=p||y}o(Object.assign(new Error(y),{status:u.statusCode}))}})});l.on("error",o),l.end()})}async getUserCompanies(){let e=this.config.serverUrl.replace(/\/$/,""),n=encodeURIComponent(this.config.username),r=`${e}/api/v2/odata/${this.config.company}/Ice.BO.UserFileSvc/UserFiles('${n}')/UserComps?$select=Company,Name`,o=await this.requestGet(r);return(Array.isArray(o?.value)?o.value:[]).map(s=>s.Company).filter(Boolean)}async requestRaw(e,n){return this._send(r=>this._requestRawWith(e,n,r))}_requestRawWith(e,n,r){return new Promise((o,i)=>{let s=new URL(e),a=s.protocol==="https:",c=a?zs:Ks,l={hostname:s.hostname,port:s.port||(a?443:80),path:s.pathname+s.search,method:"POST",headers:{...r,"Content-Length":Buffer.byteLength(n)},rejectUnauthorized:!1},u=c.request(l,p=>{let y="";p.on("data",A=>{y+=A}),p.on("end",()=>{if(p.statusCode&&p.statusCode>=200&&p.statusCode<300)o(y);else{let A=`HTTP ${p.statusCode}`;try{let C=JSON.parse(y);A=C.ErrorMessage||C.error?.message||JSON.stringify(C,null,2)}catch{A=y||A}console.error("EFx HTTP failure status:",p.statusCode),console.error("EFx HTTP failure body:",y),i(Object.assign(new Error(A),{status:p.statusCode}))}})});u.on("error",i),u.write(n),u.end()})}async getLibraryList(){return(await this.request(this.getDesignerUrl("GetLibraryList"),{options:{kind:0,startsWith:"",rollOutMode:2,status:0}})).returnObj?.EfxLibraryList||[]}async getLibrary(e){return(await this.request(this.getDesignerUrl("GetLibrary"),{libraryId:e})).returnObj}async getDefaults(){return(await this.request(this.getDesignerUrl("GetDefaults"),{})).returnObj}async getDefaultsRaw(){let e=await this.requestRaw(this.getDesignerUrl("GetDefaults"),"{}"),n=e.match(/"returnObj"\s*:\s*(\{.*\})\s*\}$/s);return n?n[1]:e}async getLibraryRaw(e){let n=await this.requestRaw(this.getDesignerUrl("GetLibrary"),JSON.stringify({libraryId:e})),r=n.match(/"returnObj"\s*:\s*(\{.*\})\s*\}$/s);return r?r[1]:n}async applyChangesRaw(e){let n=`{"libraryTableset":${e}}`,r=await this.requestRaw(this.getDesignerUrl("ApplyChangesWithDiagnostics"),n);try{let o=JSON.parse(r);return{diagnostics:o.returnObj?.diagnostics||o.parameters?.diagnostics||[]}}catch{return{diagnostics:[]}}}async applyChanges(e){let n=await this.request(this.getDesignerUrl("ApplyChangesWithDiagnostics"),{libraryTableset:e});return{tableset:n.returnObj?.libraryTableset||n.parameters?.libraryTableset||e,diagnostics:n.returnObj?.diagnostics||n.parameters?.diagnostics||[]}}async saveFunctionBody(e,n,r){let o=await this.getLibraryRaw(e),i=this._patchFunctionBody(o,n,r,"U"),{diagnostics:s}=await this.applyChangesRaw(i),a=(s||[]).filter(c=>typeof c=="object"?(c.Severity??2)>=2:/\berror\b/i.test(String(c)));if(a.length)throw new Error(a.map(c=>typeof c=="object"?c.Message||JSON.stringify(c):String(c)).join("; "));return{diagnostics:s||[]}}async getLibraryExact(e){let n=Gs.parse(await this.getLibraryRaw(e)),r=n.returnObj||n;if(!r?.EfxLibrary?.[0])throw new Error(`Library ${e} not found on server`);return r}async applyExact(e){let{diagnostics:n}=await this.applyChangesRaw(Gs.stringify(e)),r=n||[];return{diagnostics:r,errors:r.filter(o=>typeof o=="object"?(o.Severity??2)>=2:/\berror\b/i.test(String(o))).map(o=>typeof o=="object"?[o.Code,o.Message].filter(Boolean).join(": ")||JSON.stringify(o):String(o))}}async uninstallLibrary(e){return((await this.request(this.getDesignerUrl("UninstallLibrary"),{libraryId:e}))?.returnObj?.BOUpdError||[]).map(r=>r.ErrorText).filter(Boolean)}async listBaqs(){let e=this.config.serverUrl.replace(/\/$/,""),n=new Map;for(let r=0;;){let o=await this.requestGet(`${e}/api/v2/odata/${this.config.company}/Ice.BO.DynamicQuerySvc/DynamicQueries?$select=QueryID,Description,Updatable&$orderby=QueryID,Company&$top=500&$skip=${r}`);if(!Array.isArray(o?.value))throw new Error("The BAQ list came back in an unexpected shape");let i=n.size;for(let a of o.value)a.QueryID&&!n.has(a.QueryID)&&n.set(a.QueryID,a);let s=o["@odata.nextLink"]||o["odata.nextLink"]||o.value.length>=500;if(!o.value.length||!s||n.size===i)break;r+=o.value.length}return[...n.values()]}async getBaq(e){let n=this.config.serverUrl.replace(/\/$/,""),o=(await this.request(`${n}/api/v2/odata/${this.config.company}/Ice.BO.DynamicQuerySvc/GetByID`,{queryID:e}))?.returnObj;if(o?.DynamicQuery?.[0]?.QueryID!==e)throw new Error(`BAQ ${e} not found`);return o}async runBaq(e,n,r){let o=this.config.serverUrl.replace(/\/$/,""),i=Object.entries(n||{}).map(([a,c])=>`&${encodeURIComponent(a)}=${encodeURIComponent(c===null?"":typeof c=="object"?JSON.stringify(c):c)}`).join(""),s=await this.requestGet(`${o}/api/v2/odata/${this.config.company}/BaqSvc/${encodeURIComponent(e)}/Data?$top=${r}${i}`);if(!Array.isArray(s?.value))throw new Error("The BAQ answer had no rows array");return s.value}async promoteToProduction(e){await this.request(this.getDesignerUrl("PromoteToProduction"),{libraryID:e})}async regenerateLibrary(e){let n=await this.request(this.getDesignerUrl("RegenerateLibrary"),{libraryID:e});return console.log("EFx Regenerate raw result:",JSON.stringify(n,null,2)),{errors:n.returnObj?.BOUpdError||n.returnObj?.BOUpdErrorList||n.returnObj?.BOUpdErrorTableset?.BOUpdError||n.parameters?.result?.BOUpdError||n.parameters?.result?.BOUpdErrorList||n.parameters?.result?.BOUpdErrorTableset?.BOUpdError||n.parameters?.errors||n.errors||[],raw:n}}async demoteFromProduction(e){await this.request(this.getDesignerUrl("DemoteFromProduction"),{libraryID:e})}async lockLibrary(e){await this.request(this.getDesignerUrl("LockLibrary"),{libraryID:e})}async releaseLibrary(e){await this.request(this.getDesignerUrl("ReleaseLibrary"),{libraryID:e})}async validateFunctionRaw(e,n,r,o){let i=await this.getLibraryRaw(e),s=t.packCode(r,o||""),c=`{"libraryTableset":${this._patchFunctionBody(i,n,s,"U")}}`,l=await this.requestRaw(this.getDesignerUrl("ApplyChangesWithDiagnostics"),c);try{let u=JSON.parse(l),p=u.returnObj?.diagnostics||u.parameters?.diagnostics||[],y=p.some(A=>typeof A=="object"?(A.Severity??2)>=2:/\berror\b/i.test(String(A)));return{diagnostics:p,saved:!y,newBody:s}}catch{return{diagnostics:[],saved:!1,newBody:s}}}async validateFunctionViaWrapper(e,n,r,o,i="Utilities",s="ApplyChangesWithDiagnostics",a=null){let c=a;if((!c?.EfxLibrary?.[0]||!c.EfxFunction?.some(C=>C.FunctionID===n))&&(c=await this.getLibrary(e)),!c?.EfxLibrary?.[0]){let C=`Library '${e}' not found`;return{saved:!1,diagnostics:[{Severity:2,Message:C}],errors:[C],outResult:"",outMsg:"",raw:null,newBody:null}}let l=c.EfxFunction?.find(C=>C.FunctionID===n);if(!l){let C=`Function '${n}' not found in library '${e}'`;return{saved:!1,diagnostics:[{Severity:2,Message:C}],errors:[C],outResult:"",outMsg:"",raw:null,newBody:null}}let u={...c.EfxLibrary[0],RowMod:"U"},p={...l,Code:r,Usings:o||"",Body:"",RowMod:"U"},y={EfxLibrary:[u],EfxFunction:[p]},A;try{A=await this.request(this.getEfxUrl(i,s),{inFunctionID:n,inDS:y})}catch(C){if(/HTTP 404/.test(C.message))try{let B=await this.validateFunctionRaw(e,n,r,o);return{saved:B.saved,diagnostics:B.diagnostics||[],errors:B.saved?[]:B.diagnostics?.map(P=>P.Message||String(P))||["Save failed"],outResult:B.saved?"Success":"",outMsg:B.saved?"Saved Successfully":"Save failed",raw:null,newBody:B.saved?B.newBody:null}}catch(B){let P=B.message||String(B);return{saved:!1,diagnostics:[{Severity:2,Message:P}],errors:[P],outResult:"",outMsg:P,raw:null,newBody:null}}throw C}return this._parseWrapperOutput(A,r,o)}_parseWrapperOutput(e,n,r){let o=e?.outMsg??e?.parameters?.outMsg??"",i=e?.outResult??e?.parameters?.outResult??"",s=e?.outSuccess??e?.parameters?.outSuccess??!1,a=[],c=new Set,l=E=>{let S=E.trim();S&&!c.has(S)&&(c.add(S),a.push(S))};for(let E of String(o).split(/\r?\n/)){let S=E.match(/^Error:\s*(.+)$/i);if(S){l(S[1]);continue}/\(\d+,\d+\):\s*(?:error|warning)\s+CS/i.test(E)&&l(E)}let u=a.filter(E=>!/\(\d+,\d+\):\s*warning\s+CS/i.test(E)),p=s===!0||u.length===0&&/Saved Successfully/i.test(o),y=a.map(E=>{let S=E.match(/\((\d+),(\d+)\):\s*(?:error|warning)/i)||E.match(/\((\d+),(\d+)\)/)||E.match(/\bline\s+(\d+)/i);return{Severity:/\(\d+,\d+\):\s*warning\s+CS/i.test(E)?1:2,Message:E,Line:S?parseInt(S[1],10):void 0,Column:S&&S[2]!==void 0?parseInt(S[2],10):void 0}}),A=String(n).split(/\r?\n/),C=new Map;for(let E of y){if(!E.Line||!E.Column)continue;let S=E.Message.match(/'([^']+)'/);if(!(!S||!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(S[1]))){for(let N=0;N<A.length;N++)if(A[N].slice(E.Column-1).startsWith(S[1])){let U=E.Line-(N+1);U>=0&&C.set(U,(C.get(U)||0)+1)}}}let B=0,P=0,q=!1;for(let[E,S]of C)S>P?(P=S,B=E,q=!1):S===P&&E!==B&&(q=!0);if(P>0&&!q&&B>0)for(let E of y)E.Line&&(E.Line=Math.max(1,E.Line-B));return{saved:p,diagnostics:y,errors:a,outResult:i,outMsg:o,raw:e,newBody:t.packCode(n,r||"")}}async applyFunctionsViaWrapper(e,n,r,o="Utilities",i="ApplyChangesWithDiagnostics"){let s={...r.EfxLibrary[0],RowMod:"U"},a=n.map(q=>{let E=r.EfxFunction.find(S=>S.FunctionID===q.functionId);if(!E)throw new Error(`Function '${q.functionId}' not found in library '${e}'`);return{...E,Code:q.code,Usings:q.usings||"",Body:"",RowMod:"U"}}),c=await this.request(this.getEfxUrl(o,i),{inFunctionID:"",inDS:{EfxLibrary:[s],EfxFunction:a}}),l=c?.outMsg??c?.parameters?.outMsg??"",u=c?.outResult??c?.parameters?.outResult??"";if(/FunctionID '' not found in inDS\.EfxFunction/.test(l))return{saved:!1,perFunction:{},outMsg:l,outResult:u,oldWrapper:!0};let p=String(l).split(/\r?\n/),y=n.map(q=>q.functionId),A=q=>{let E=q.match(/(?:^|[\s:\\/])([A-Za-z_][A-Za-z0-9_]*)\.cs\(\d+,\d+\)/);return E&&y.includes(E[1])?E[1]:null},C=p.filter(q=>/^(Error|Unexpected|Message|Inner):/i.test(q)&&!A(q)),B={};for(let q of n){let S=[...p.filter(U=>A(U)===q.functionId),...C,.../Saved Successfully/i.test(l)?["Saved Successfully"]:[]].join(`
`),N=c?.outSuccess??c?.parameters?.outSuccess??!1;B[q.functionId]=this._parseWrapperOutput({outMsg:S,outResult:u,outSuccess:N},q.code,q.usings)}return{saved:(c?.outSuccess??c?.parameters?.outSuccess)===!0||/Saved Successfully/i.test(l)&&!p.some(q=>/^Error:/i.test(q)),perFunction:B,outMsg:l,outResult:u,oldWrapper:!1}}_patchFunctionBody(e,n,r,o){let i=`"FunctionID":${JSON.stringify(n)}`,s=JSON.stringify(r),a=this._setParentLibraryRowMod(e,o),c=a.indexOf('"EfxFunction":[');if(c<0)throw new Error("EfxFunction array not found");let u=a.indexOf("[",c)+1;for(;u<a.length;){let p=a.indexOf("{",u);if(p<0)break;let y=this._findJsonObjectEnd(a,p,"EfxFunction row"),A=a.slice(p,y+1);if(!A.includes(i)){u=y+1;continue}let C=this._replaceJsonStringValue(A,"Body",s);return C=this._replaceJsonStringValue(C,"RowMod",JSON.stringify(o)),a.slice(0,p)+C+a.slice(y+1)}throw new Error(`Function ${n} not found in raw tableset`)}_setParentLibraryRowMod(e,n){let r=e.indexOf('"EfxLibrary":[');if(r<0)throw new Error("EfxLibrary array not found");let o=e.indexOf("[",r),i=e.indexOf("{",o);if(i<0)throw new Error("No EfxLibrary row found");let s=this._findJsonObjectEnd(e,i,"EfxLibrary row"),a=e.slice(i,s+1),c=this._replaceJsonStringValue(a,"RowMod",JSON.stringify(n));return e.slice(0,i)+c+e.slice(s+1)}_findJsonObjectEnd(e,n,r){let o=0,i=!1,s=!1;for(let a=n;a<e.length;a++){let c=e[a];if(i){if(s){s=!1;continue}if(c==="\\"){s=!0;continue}c==='"'&&(i=!1);continue}if(c==='"'){i=!0;continue}if(c==="{")o++;else if(c==="}"&&(o--,o===0))return a}throw new Error(`Malformed ${r}`)}_replaceJsonStringValue(e,n,r){let o=`"${n}":`,i=e.lastIndexOf(o);if(i<0)throw new Error(`${n} not found in object`);let s=i+o.length;for(;/\s/.test(e[s]||"");)s++;if(e[s]!=='"')throw new Error(`${n} value is not a JSON string`);let a=s+1,c=!1;for(;a<e.length;a++){let l=e[a];if(c){c=!1;continue}if(l==="\\"){c=!0;continue}if(l==='"')break}return e.slice(0,s)+r+e.slice(a+1)}async executeFunction(e,n,r,o,i=!1){let s=this.getEfxUrl(e,n,o,i);return this.request(s,r)}async saveSignatures(e,n,r){let o=await this.getLibraryRaw(e),i=JSON.parse(o);if(!i?.EfxLibrary?.[0])throw new Error(`Library '${e}' not found`);if(!i.EfxFunction?.find(S=>S.FunctionID===n))throw new Error(`Function '${n}' not found in library '${e}'`);let s=(i.EfxFunctionSignature||[]).filter(S=>S.FunctionID===n),a=(i.EfxFunctionSignature||[]).reduce((S,N)=>Math.max(S,N.ParameterID||0),0)+1,l=o.indexOf('"EfxFunctionSignature":[');if(l<0)throw new Error("EfxFunctionSignature array not found");let u=o.indexOf("[",l),p=this._rawFindClose(o,u,"[","]"),y=[],A=u+1;for(;A<p;){let S=o.indexOf("{",A);if(S<0||S>=p)break;let N=this._rawFindClose(o,S,"{","}");if(N<0||N>=p)break;let U=o.slice(S,N+1),z=null;try{z=JSON.parse(U)}catch{}y.push({objStr:U,sigData:z}),A=N+1}let C=[];for(let{objStr:S,sigData:N}of y)(!N||N.FunctionID!==n)&&C.push(S);for(let S of r){let N=s.find(U=>U.ArgumentName===S.ArgumentName&&!!U.Response==!!S.Response);if(N){let{objStr:U}=y.find(f=>f.sigData?.ArgumentName===N.ArgumentName&&!!f.sigData?.Response==!!N.Response)||{};if(!U)continue;if(!(N.DataType!==(S.DataType??N.DataType)||N.DataTypeInfo!==(S.DataTypeInfo??N.DataTypeInfo)||!!N.Optional!=!!(S.Optional??N.Optional)||N.DefaultValue!==(S.DefaultValue??N.DefaultValue)||N.Order!==(S.Order??N.Order)))C.push(U);else{let f=U;f=this._rawSetStringProp(f,"DataType",S.DataType??N.DataType),f=this._rawSetStringProp(f,"DataTypeInfo",S.DataTypeInfo??N.DataTypeInfo??""),f=this._rawSetBoolProp(f,"Optional",S.Optional??N.Optional??!1),f=this._rawSetStringProp(f,"DefaultValue",S.DefaultValue??N.DefaultValue??""),f=this._rawSetIntProp(f,"Order",S.Order??N.Order),f=this._rawSetStringProp(f,"RowMod","U"),C.push(U),C.push(f)}}else{let U={LibraryID:e,FunctionID:n,Response:!!S.Response,ParameterID:a++,ArgumentName:S.ArgumentName,Order:S.Order??C.length,DataType:S.DataType||"System.String",DataTypeInfo:S.DataTypeInfo||"",Optional:S.Optional??!1,DefaultValue:S.DefaultValue??"",SysRevID:0,SysRowID:"00000000-0000-0000-0000-000000000000",BitFlag:0,RowMod:"A"};C.push(JSON.stringify(U))}}for(let S of s)if(!r.some(U=>U.ArgumentName===S.ArgumentName&&!!U.Response==!!S.Response)){let{objStr:U}=y.find(f=>f.sigData?.ArgumentName===S.ArgumentName&&!!f.sigData?.Response==!!S.Response)||{};if(!U)continue;let z=this._rawSetStringProp(U,"RowMod","D");C.push(U),C.push(z)}let B=o.slice(0,u+1)+C.join(",")+o.slice(p);B=this._setParentLibraryRowMod(B,"U"),B=this._setEfxFunctionRowMod(B,n,"U"),JSON.parse(B);let P=await this.applyChangesRaw(B),q=(P.diagnostics||[]).some(S=>typeof S=="object"?(S.Severity??2)>=2:/\berror\b/i.test(String(S))),E=r.map((S,N)=>{let U=s.find(z=>z.ArgumentName===S.ArgumentName&&!!z.Response==!!S.Response);return U?{...U,DataType:S.DataType??U.DataType,DataTypeInfo:S.DataTypeInfo??U.DataTypeInfo??"",Optional:S.Optional??U.Optional??!1,DefaultValue:S.DefaultValue??U.DefaultValue??"",Order:S.Order??N}:{LibraryID:e,FunctionID:n,Response:!!S.Response,ArgumentName:S.ArgumentName,DataType:S.DataType||"System.String",DataTypeInfo:S.DataTypeInfo||"",Optional:S.Optional??!1,DefaultValue:S.DefaultValue??"",Order:S.Order??N}});return{saved:!q,diagnostics:P.diagnostics||[],updatedSigs:E}}_rawFindClose(e,n,r,o){let i=0,s=!1,a=!1;for(let c=n;c<e.length;c++){let l=e[c];if(s){if(a){a=!1;continue}if(l==="\\"){a=!0;continue}l==='"'&&(s=!1);continue}if(l==='"'){s=!0;continue}if(l===r)i++;else if(l===o&&(i--,i===0))return c}return-1}_rawSetStringProp(e,n,r){let o=`"${n}":`,i=e.indexOf(o);if(i<0)throw new Error(`Property "${n}" not found`);let s=i+o.length;for(;e[s]===" ";)s++;let a;if(e[s]==='"'){a=s+1;let c=!1;for(;a<e.length;a++){let l=e[a];if(c){c=!1;continue}if(l==="\\"){c=!0;continue}if(l==='"'){a++;break}}}else for(a=s;a<e.length&&e[a]!==","&&e[a]!=="}"&&e[a]!==" "&&e[a]!==`
`&&e[a]!=="\r";)a++;return e.slice(0,s)+JSON.stringify(r)+e.slice(a)}_rawSetBoolProp(e,n,r){let o=`"${n}":`,i=e.indexOf(o);if(i<0)throw new Error(`Property "${n}" not found`);let s=i+o.length;for(;e[s]===" ";)s++;let a=s;for(;a<e.length&&e[a]!==","&&e[a]!=="}"&&e[a]!==" ";)a++;return e.slice(0,s)+(r?"true":"false")+e.slice(a)}_rawSetIntProp(e,n,r){let o=`"${n}":`,i=e.indexOf(o);if(i<0)throw new Error(`Property "${n}" not found`);let s=i+o.length;for(;e[s]===" ";)s++;let a=s;for(;a<e.length&&e[a]!==","&&e[a]!=="}"&&e[a]!==" ";)a++;return e.slice(0,s)+String(Math.floor(r))+e.slice(a)}_setEfxFunctionRowMod(e,n,r){let o=`"FunctionID":${JSON.stringify(n)}`,i=e.indexOf('"EfxFunction":[');if(i<0)throw new Error("EfxFunction array not found");let a=e.indexOf("[",i)+1;for(;a<e.length;){let c=e.indexOf("{",a);if(c<0)break;let l=this._findJsonObjectEnd(e,c,"EfxFunction row"),u=e.slice(c,l+1);if(u.includes(o)){let p=this._replaceJsonStringValue(u,"RowMod",JSON.stringify(r));return e.slice(0,c)+p+e.slice(l+1)}a=l+1}throw new Error(`EfxFunction row for '${n}' not found`)}static extractCode(e){try{let n=JSON.parse(e);return{code:n.Code||"",usings:n.Usings||""}}catch{return{code:e,usings:""}}}static packCode(e,n=""){return JSON.stringify({Code:e,Usings:n})}};ht.EpicorClient=ri});var di=se((Kb,la)=>{"use strict";var Hr=require("fs"),ii=require("path"),Cu=require("https"),Su=require("http"),Qs=require("crypto"),{spawn:Au}=require("child_process"),{StringDecoder:ku}=require("string_decoder"),Iu=600*1e3,Js="homepage__erp.token.auth",Tu=300*1e3,Qt=t=>new Promise(e=>setTimeout(e,t));function $u(){return process.env.EFX_PREVIEW_BROWSER?[process.env.EFX_PREVIEW_BROWSER]:process.platform==="darwin"?["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome","/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge","/Applications/Chromium.app/Contents/MacOS/Chromium"]:process.platform==="win32"?[process.env.PROGRAMFILES,process.env["PROGRAMFILES(X86)"],process.env.LOCALAPPDATA].filter(Boolean).flatMap(e=>[ii.join(e,"Google","Chrome","Application","chrome.exe"),ii.join(e,"Microsoft","Edge","Application","msedge.exe")]):["/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium","/usr/bin/chromium-browser","/usr/bin/microsoft-edge"]}function Nu(){let t=$u(),e=t.find(n=>{try{return Hr.statSync(n).isFile()}catch{return!1}});if(!e)throw new Error(`No Chrome, Edge or Chromium found for previews. Tried: ${t.join(", ")}. Set EFX_PREVIEW_BROWSER to the browser executable.`);return e}var si=class{constructor(e){this.nextId=1,this.pending=new Map,this.listeners=new Set,this.buf="",this.decoder=new ku("utf8"),this.toBrowser=e.stdio[3],this.dead=null,e.stdio[4].on("data",n=>this.onData(n)),this.toBrowser.on("error",n=>this.fail(n)),e.stdio[4].on("error",n=>this.fail(n)),e.on("error",n=>this.fail(n)),e.on("exit",()=>this.fail(new Error("Preview browser exited")))}fail(e){this.dead||(this.dead=e);for(let n of this.pending.values())n.reject(new Error(`Browser connection lost: ${e.message}`));this.pending.clear()}onData(e){this.buf+=this.decoder.write(e);let n;for(;(n=this.buf.indexOf("\0"))>=0;){let r=this.buf.slice(0,n);this.buf=this.buf.slice(n+1);let o;try{o=JSON.parse(r)}catch{continue}let i=o.id&&this.pending.get(o.id);if(i)this.pending.delete(o.id),o.error?i.reject(new Error(o.error.message)):i.resolve(o.result);else if(o.method)for(let s of this.listeners)s(o)}}send(e,n={},r){if(this.dead)return Promise.reject(new Error(`Browser connection lost: ${this.dead.message}`));let o=this.nextId++;return new Promise((i,s)=>{this.pending.set(o,{resolve:i,reject:s}),this.toBrowser.write(JSON.stringify({id:o,method:e,params:n,...r?{sessionId:r}:{}})+"\0",a=>{a&&this.pending.has(o)&&(this.pending.delete(o),s(new Error(`Browser connection lost: ${a.message}`)))})})}on(e){return this.listeners.add(e),()=>this.listeners.delete(e)}},Rt={shot:null,window:null,signin:null,signinHidden:null},Bu=new Set(["shot","signinHidden"]),Lu=["--app=data:text/html,<title>Sign in</title>","--window-size=500,720"];function Vr(){let t=Rt.shot;t&&(clearTimeout(t.idleTimer),t.idleTimer=setTimeout(()=>{zr("shot")},Iu),t.idleTimer.unref&&t.idleTimer.unref())}async function li(t,e){let n=Rt[t];if(n&&n.userDataDir===e&&n.proc.exitCode===null)return t==="shot"&&Vr(),n;await zr(t);for(let[s,a]of Object.entries(Rt))a&&a.userDataDir===e&&await zr(s);ar.has(e)&&await ar.get(e),Hr.mkdirSync(e,{recursive:!0});let r=["--remote-debugging-pipe",`--user-data-dir=${e}`,"--no-first-run","--no-default-browser-check","--disable-extensions"];Bu.has(t)&&r.unshift("--headless=new"),t==="shot"&&r.push("--hide-scrollbars");let o=t==="signin"?Lu:["about:blank"],i=Au(Nu(),[...r,...o],{stdio:["ignore","ignore","ignore","pipe","pipe"]});return await new Promise((s,a)=>{i.once("spawn",s),i.once("error",a)}),Rt[t]={proc:i,cdp:new si(i),userDataDir:e,idleTimer:null},t==="shot"&&Vr(),Rt[t]}var ar=new Map;async function zr(t){for(let e of t?[t]:Object.keys(Rt)){let n=Rt[e];if(Rt[e]=null,e==="shot")for(let i of Zt.values())clearTimeout(i.timer);if(e==="shot"&&Zt.clear(),!n)continue;clearTimeout(n.idleTimer);let r=n.proc.exitCode!==null||n.proc.signalCode!==null?Promise.resolve():new Promise(i=>n.proc.once("exit",i)),o=(async()=>{try{await Promise.race([n.cdp.send("Browser.close"),Qt(2e3)])}catch{}await Promise.race([r,Qt(4e3)]),n.proc.exitCode===null&&n.proc.signalCode===null&&(n.proc.kill(),await Promise.race([r,Qt(2e3)]))})();ar.set(n.userDataDir,o);try{await o}finally{ar.get(n.userDataDir)===o&&ar.delete(n.userDataDir)}}}function Zs(t,{app:e,layer:n,company:r,site:o}){let i=new URLSearchParams({channelid:Qs.randomUUID(),preview:"true",layerVersion:"0",baseAppVersion:"0",layerNames:n,company:r,autoload:"false"});return o&&i.set("site",o),`${t}/Apps/Erp/Home/#/view/preview/${encodeURIComponent(e)}?${i}`}function ai(t,e,n){let r=new URL(t),o=r.protocol==="https:"?Cu:Su,i=n??"";return new Promise((s,a)=>{let c=o.request(r,{method:"POST",headers:{...e,"Content-Length":Buffer.byteLength(i)},rejectUnauthorized:!1},l=>{let u="";l.on("data",p=>{u+=p}),l.on("end",()=>{if(l.statusCode<200||l.statusCode>=300)return a(new Error(`${r.pathname} returned HTTP ${l.statusCode}: ${u.slice(0,300)}`));try{s(JSON.parse(u))}catch{a(new Error(`${r.pathname} returned non-JSON`))}})});c.on("error",a),c.setTimeout(3e4,()=>c.destroy(new Error(`${r.pathname} timed out`))),c.end(i)})}var oi=new Map;async function ea(t,e,n){let r=`${t}|${e.username}`,o=oi.get(r);if(!n&&o&&o.expiresUTC-Date.now()>Tu)return o;if(e.authType==="entra"){let p=await Ou(t,e);return oi.set(r,p),p}let{Authorization:i}=await e.authHeaders(),s=await ai(`${t}/api/TokenResource/`,{Authorization:i,Accept:"application/json","Content-Type":"application/x-www-form-urlencoded"});if(!s.AccessToken)throw new Error("TokenResource returned no AccessToken");let a=await ai(`${t}/api/v2/Ice.Lib.SessionModSvc/Login`,{Authorization:`Bearer ${s.AccessToken}`,Accept:"application/json","Content-Type":"application/json",callSettings:JSON.stringify({Company:"",Plant:""}),contextheader:JSON.stringify({Context:{BpmData:[],Client:[]}})},"{}");if(!a.returnObj)throw new Error("SessionModSvc/Login returned no session id");let c=Date.now(),l=Number(s.ExpiresIn)||3600,u={token:s.AccessToken,createdUTC:c,expiresUTC:c+l*1e3,expiresInSecs:l,sessionId:a.returnObj};return oi.set(r,u),u}async function Ou(t,e){let n=await e.authHeaders(),r=String(n.Authorization||"").replace(/^Bearer\s+/i,""),o=await ai(`${t}/api/v2/Ice.Lib.SessionModSvc/Login`,{...n,Accept:"application/json","Content-Type":"application/json",callSettings:JSON.stringify({Company:"",Plant:""}),contextheader:JSON.stringify({Context:{BpmData:[],Client:[]}})},"{}");if(!o.returnObj)throw new Error("SessionModSvc/Login returned no session id");let i=Date.now(),s=i+3600*1e3;try{let a=JSON.parse(Buffer.from(r.split(".")[1],"base64").toString("utf-8")).exp;a&&(s=a*1e3)}catch{}return{token:r,createdUTC:i,expiresUTC:s,expiresInSecs:Math.max(60,Math.round((s-i)/1e3)),sessionId:o.returnObj}}async function ta(t,e,n,r){let o=new URL(e),i=`${o.pathname.replace(/\/+$/,"")}/Apps/Erp/Home`;await t("Network.deleteCookies",{name:Js,domain:o.hostname}),await t("Network.setCookie",{name:Js,value:encodeURIComponent(JSON.stringify({url:e,userId:n,password:"",token:r.token,createdUTC:r.createdUTC,expiresUTC:r.expiresUTC,expiresInSecs:r.expiresInSecs})),url:`${o.origin}${i}/`,path:i,secure:o.protocol==="https:",sameSite:"Strict",expires:Math.floor(r.expiresUTC/1e3)});let s=`appData.khp${i.toLowerCase()}/`,a={ep:{session:{server:{authMethod:1,availableAuthMethods:[1],azureUserId:"",configKey:"ep.session.server",idpUserId:"",inDemoMode:!1,objectCreationDate:new Date().toISOString(),objectKind:2,objectName:"EpErpSessionService",requestedAuthMethod:"",restPath:"api/v2/odata",restProtocol:o.protocol.replace(":",""),serverUrl:e,ssoUserId:"",systemCode:"ERP",userId:n}}},khp:{settings:{SessionId:r.sessionId,IsValidSession:!0,UserId:n,CurrentAuthMode:1,AppServerUrl:e,LicenseType:"Default"}}};await t("Page.addScriptToEvaluateOnNewDocument",{source:`try { if (location.pathname.toLowerCase().startsWith(${JSON.stringify(i.toLowerCase())})) localStorage.setItem(${JSON.stringify(s)}, ${JSON.stringify(JSON.stringify(a))}); } catch (e) {}`})}async function na(t,e){let n=await t("Page.captureScreenshot",{format:"png"});Hr.mkdirSync(ii.dirname(e),{recursive:!0}),Hr.writeFileSync(e,Buffer.from(n.data,"base64"))}var Fu=new Set(["WebSocket","EventSource","Ping"]),_u=/signalr|\/negotiate|\/poll|\/connect\b/i;function ci(t,e){let n=0;for(let r of t.inflight.values())r>=e&&n++;return n}async function ra(t,{cfg:e,app:n,layer:r,company:o,site:i,userDataDir:s,width:a,height:c},l,u){let p=e.serverUrl.replace(/\/+$/,""),y=await ea(p,e,l),{cdp:A}=await li(t,s),{targetId:C}=await A.send("Target.createTarget",{url:"about:blank"}),{sessionId:B}=await A.send("Target.attachToTarget",{targetId:C,flatten:!0}),P={targetId:C,loaded:!1,lastNet:Date.now(),inflight:new Map,title:"",settled:!1,send:(E,S)=>A.send(E,S,B)},q=A.on(E=>{if(E.sessionId!==B)return;let S=E.params||{};if(E.method==="Page.loadEventFired")P.loaded=!0;else if(E.method==="Network.requestWillBeSent"){if(Fu.has(S.type)||_u.test(S.request&&S.request.url||""))return;P.inflight.set(S.requestId,Date.now()),P.lastNet=Date.now()}else(E.method==="Network.loadingFinished"||E.method==="Network.loadingFailed")&&P.inflight.delete(S.requestId)&&(P.lastNet=Date.now())});P.close=()=>{q(),A.send("Target.closeTarget",{targetId:C}).catch(()=>{})};try{return await P.send("Network.enable"),await P.send("Page.enable"),await P.send("Emulation.setDeviceMetricsOverride",{width:a,height:c,deviceScaleFactor:1,mobile:!1}),await ta(P.send,p,e.username,y),await P.send("Page.navigate",{url:Zs(p,{app:n,layer:r,company:o,site:i})}),await oa(P,{freshSession:l,failShot:u}),P}catch(E){throw P.close(),E}}async function oa(t,{freshSession:e=!1,failShot:n,timeoutMs:r=45e3}={}){let o=Date.now(),i={},s=0;for(t.settled=!1;Date.now()-o<r;){await Qt(500);try{let l=await t.send("Runtime.evaluate",{expression:"({ hash: location.hash, title: document.title, invalid: /Invalid Session/i.test(document.body ? document.body.innerText : '') })",returnByValue:!0});i=l&&l.result&&l.result.value||i}catch{continue}if(i.invalid||/^#\/login/i.test(i.hash||"")){if(s=s||Date.now(),i.invalid||Date.now()-s>8e3){n&&await na(t.send,n);let l=new Error(`Kinetic didn't accept the session (${i.invalid?"Invalid Session":"stayed on login"}).${n?` Screenshot of what it showed: ${n}`:""}`);throw l.sessionRejected=!e,l}continue}s=0;let a=Date.now()-t.lastNet>2e3&&!ci(t,Date.now()-5e3),c=/\|\s*Preview$/i.test(i.title||"");if(t.loaded&&a&&(c||Date.now()-o>15e3)){t.settled=!0;break}}t.title=i.title||""}async function ia(t){try{return await t(!1)}catch(e){if(!e.sessionRejected)throw e;return t(!0)}}function Mu(t){return ia(async e=>{let n=t.width||1440,r=t.height||900,o=await ra("shot",{...t,width:n,height:r},e,t.outFile);try{return await Qt(400),await na(o.send,t.outFile),{image:t.outFile,settled:o.settled,title:o.title,width:n,height:r}}finally{o.close(),Vr()}})}var Pu=900*1e3,Zt=new Map,Xs={Enter:13,Tab:9,Backspace:8,Escape:27,Delete:46,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40,Home:36,End:35,PageUp:33,PageDown:34};function sa(t){let e=Zt.get(t);e&&(clearTimeout(e.timer),e.timer=setTimeout(()=>{ca(t)},Pu),e.timer.unref&&e.timer.unref(),Vr())}async function aa(t){let e=await t.send("Page.captureScreenshot",{format:"jpeg",quality:70}),n=t.title;try{n=(await t.send("Runtime.evaluate",{expression:"document.title",returnByValue:!0})).result.value}catch{}return{frame:e.data,mime:"image/jpeg",title:n}}var Ru=1500;async function Uu(t,e){let n=Date.now();for(await Qt(80);Date.now()-n<Ru&&(ci(t,e)||Date.now()-t.lastNet<120);)await Qt(40);return ci(t,e)}async function qu(t){let e=t.width||1280,n=t.height||760,r=await ia(i=>ra("shot",{...t,width:e,height:n},i)),o=Qs.randomUUID();return Zt.set(o,{page:r,timer:null}),sa(o),{viewId:o,width:e,height:n,...await aa(r)}}async function ju(t,e=[]){let n=Zt.get(t);if(!n)throw new Error("This preview has closed. Reopen it.");sa(t);let{page:r}=n,o=r.send,i=Date.now(),s=!1;for(let p of e)if(p.type==="click"||p.type==="dblclick"){let y=Number(p.x),A=Number(p.y),C=p.type==="dblclick"?2:Math.min(Math.max(Number(p.count)||1,1),3);await o("Input.dispatchMouseEvent",{type:"mouseMoved",x:y,y:A});for(let B=p.type==="dblclick"?1:C;B<=C;B++)await o("Input.dispatchMouseEvent",{type:"mousePressed",x:y,y:A,button:"left",clickCount:B}),await o("Input.dispatchMouseEvent",{type:"mouseReleased",x:y,y:A,button:"left",clickCount:B})}else if(p.type==="type"&&p.text)await o("Input.insertText",{text:String(p.text)});else if(p.type==="key"&&Xs[p.key]){let y={key:p.key,code:p.key,windowsVirtualKeyCode:Xs[p.key],modifiers:p.shift?8:0};await o("Input.dispatchKeyEvent",{type:"rawKeyDown",...y}),await o("Input.dispatchKeyEvent",{type:"keyUp",...y})}else p.type==="scroll"?await o("Input.dispatchMouseEvent",{type:"mouseWheel",x:Number(p.x)||0,y:Number(p.y)||0,deltaX:Number(p.dx)||0,deltaY:Number(p.dy)||0}):p.type==="reload"&&(r.loaded=!1,await o("Page.reload",{ignoreCache:!0}),s=!0);let a=Date.now(),c=0;s?await oa(r,{freshSession:!0}):e.length&&(e.some(p=>p.type!=="wait")&&(r.inputAt=i),c=await Uu(r,r.inputAt||i));let l=Date.now();return{...await aa(r),pending:c,timing:{input:a-i,wait:l-a,shot:Date.now()-l}}}function ca(t){let e=Zt.get(t);return e?(Zt.delete(t),clearTimeout(e.timer),e.page.close(),!0):!1}async function Wu({cfg:t,app:e,layer:n,company:r,site:o,userDataDir:i}){let s=t.serverUrl.replace(/\/+$/,""),a=await ea(s,t,!1),{cdp:c}=await li("window",`${i}-window`),{targetId:l}=await c.send("Target.createTarget",{url:"about:blank",newWindow:!0}),{sessionId:u}=await c.send("Target.attachToTarget",{targetId:l,flatten:!0}),p=(A,C)=>c.send(A,C,u);await p("Network.enable"),await p("Page.enable"),await ta(p,s,t.username,a),await p("Page.navigate",{url:Zs(s,{app:e,layer:n,company:r,site:o})}),await p("Page.bringToFront").catch(()=>{});let{targetInfos:y}=await c.send("Target.getTargets");for(let A of y)A.type==="page"&&A.targetId!==l&&A.url==="about:blank"&&c.send("Target.closeTarget",{targetId:A.targetId}).catch(()=>{});return{opened:!0,sessionExpires:new Date(a.expiresUTC).toISOString()}}la.exports={capturePreview:Mu,openPreviewWindow:Wu,liveOpen:qu,liveInput:ju,liveClose:ca,closeBrowser:zr,getBrowser:li}});var ui=se((Gb,pa)=>{"use strict";var{getBrowser:Hu,closeBrowser:da}=di(),Vu={silent:"signinHidden",window:"signin"},zu='<!doctype html><meta charset=utf-8><title>Signed in</title><body style="font:15px -apple-system,Segoe UI,sans-serif;padding:40px">Signed in to EFx Manager. This window closes by itself.</body>';function Dn(t,e){return Object.assign(new Error(t),e||{})}function ua(t){let{mode:e,url:n,redirectPrefix:r,userDataDir:o,timeoutMs:i=300*1e3}=t,s=Vu[e],a=null,c=!1,l=(async()=>{let p;try{p=await Hu(s,o)}catch(B){throw Dn(`Couldn't start Chrome or Edge for sign-in: ${B.message}`,{browser:!0})}let{cdp:y,proc:A}=p,C=()=>{};try{let B;if(e==="window"){let{targetInfos:S}=await y.send("Target.getTargets"),N=S.find(U=>U.type==="page");B=N?N.targetId:(await y.send("Target.createTarget",{url:"about:blank",newWindow:!0})).targetId}else B=(await y.send("Target.createTarget",{url:"about:blank"})).targetId;let{sessionId:P}=await y.send("Target.attachToTarget",{targetId:B,flatten:!0}),q=(S,N)=>y.send(S,N,P),E=new Promise((S,N)=>{let U=!1,z=()=>w(N,Dn("Sign-in was cancelled.",{cancelled:!0})),f=setTimeout(()=>w(N,Dn("Sign-in timed out.",{timeout:!0})),i);function w(x,I){U||(U=!0,clearTimeout(f),A.removeListener("exit",z),x(I))}a=z,A.once("exit",z),C=y.on(x=>{x.sessionId===P&&x.method==="Fetch.requestPaused"?(q("Fetch.fulfillRequest",{requestId:x.params.requestId,responseCode:200,responseHeaders:[{name:"Content-Type",value:"text/html; charset=utf-8"}],body:Buffer.from(zu).toString("base64")}).catch(()=>{}),w(S,x.params.request.url)):(x.method==="Target.targetDestroyed"&&x.params.targetId===B||x.method==="Target.detachedFromTarget"&&x.params.sessionId===P)&&z()})});if(c)throw Dn("Sign-in was cancelled.",{cancelled:!0});return await y.send("Target.setDiscoverTargets",{discover:!0}).catch(()=>{}),await q("Fetch.enable",{patterns:[{urlPattern:`${r}*`,requestStage:"Request"}]}),await q("Page.enable"),await q("Page.navigate",{url:n}),e==="window"&&await q("Page.bringToFront").catch(()=>{}),await E}catch(B){throw B.cancelled||B.timeout||B.browser?B:c?Dn("Sign-in was cancelled.",{cancelled:!0}):Dn(`Sign-in browser failed: ${B.message}`,{browser:!0})}finally{C(),setTimeout(()=>{da(s)},e==="window"?800:0)}})();function u(){c=!0,a&&a(),da(s)}return{done:l,close:u}}function Ku(t){return ua(t).done}pa.exports={open:ua,capture:Ku}});var cr=se((Yb,ka)=>{"use strict";var gt=require("vscode"),Gr=require("crypto"),Gu=require("https"),Yu=require("http"),Ju=require("os"),Xu=require("path"),ma=(process.env.EFX_ENTRA_AUTHORITY||"https://login.microsoftonline.com").replace(/\/+$/,""),fa=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,Qu=/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/,Zu=60*1e3,ha=300*1e3,ep=120*1e3,ga=Xu.join(Ju.homedir(),".efx-manager","signin-browser"),tp=25*1e3,np=600*1e3,It=null,ya="",Sn=new Map,Kr=new Map,Cn=new Map,fi=new Map,Yr=new Map,mi=0;function rp(t){It=t.secrets,ya=t.extension?t.extension.id:"cpi.epicor-efx-manager"}var Qr=(t,e)=>`efx.profile.${t}.${e}`;function en(t){return t&&t.authType==="entra"?"entra":"basic"}function Zr(t,e){return Object.assign(new Error(t),{code:e})}function op(t){return Zr(`Sign-in required for EFx profile "${t.name}" \u2014 run EFx: Sign In.`,"login-required")}function hi(t){return fa.test(t.clientId||"")?!fa.test(t.tenantId||"")&&!Qu.test(t.tenantId||"")?"tenantId must be a GUID or a domain":!t.scope||/\s/.test(t.scope)?"scope is required (one scope, no spaces)":null:"clientId must be a GUID"}function gi(t){let e=hi(t);if(e)throw Zr(`EFx profile "${t.name}": ${e} (EFx: Profile Settings \u2192 Authentication).`,"config")}function ba(t,e,n){let r={Authorization:`Basic ${Buffer.from(`${t}:${e}`).toString("base64")}`};return n&&(r["x-api-key"]=n),r}function wa(){return`${gt.env.uriScheme}://${ya}/auth`}function va(t){let e=String(t.redirectUri||"").trim();return/^https:\/\//i.test(e)?e:""}function ip(t){let e=new URL(String(t||"").trim()),n=new URLSearchParams(e.search);return new URLSearchParams(e.hash.replace(/^#/,"")).forEach((r,o)=>{n.has(o)||n.set(o,r)}),n}function eo(t){let e=`${t.tenantId}|${t.clientId}|${t.scope}`.toLowerCase();return`efx.entra.${Gr.createHash("sha256").update(e).digest("hex").slice(0,24)}`}async function Ea(t){let e=await It.get(t);if(!e)return null;try{return JSON.parse(e)}catch{return null}}async function sp(t,e){await It.store(t,JSON.stringify(e))}async function xa(t){Sn.delete(t),await It.delete(t)}var pi=t=>t.toString("base64").replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");function Jr(t,e,n){let r=new URL(t),o=new URLSearchParams(e).toString(),i=r.protocol==="http:"?Yu:Gu;return new Promise((s,a)=>{let c=i.request(r,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","Content-Length":Buffer.byteLength(o),...n||{}}},l=>{let u="";l.on("data",p=>{u+=p}),l.on("end",()=>{let p=null;try{p=JSON.parse(u)}catch{}if(l.statusCode>=200&&l.statusCode<300&&p)return s(p);let y=p&&(p.error_description||p.error)||u.slice(0,300)||`HTTP ${l.statusCode}`;a(Object.assign(new Error(String(y).split(/\r?\n/)[0]),{oauthError:p&&p.error,status:l.statusCode}))})});c.on("error",a),c.setTimeout(3e4,()=>c.destroy(new Error("Microsoft token endpoint timed out"))),c.end(o)})}var Xr=t=>`${ma}/${encodeURIComponent(t.tenantId)}/oauth2/v2.0/token`,yi=t=>`${t.scope} offline_access openid profile`;function ap(t){try{let e=JSON.parse(Buffer.from(t.split(".")[1],"base64").toString("utf-8"));return e.preferred_username||e.upn||e.email||e.name||""}catch{return""}}async function bi(t,e,n){let r={refreshToken:e.refresh_token||n&&n.refreshToken,account:e.id_token&&ap(e.id_token)||n&&n.account||"",origin:n&&n.origin||e._origin||void 0,savedAt:new Date().toISOString()};if(!r.refreshToken)throw new Error("Microsoft returned no refresh token (offline_access not granted?)");return await sp(t,r),Sn.set(t,{token:e.access_token,expiresAt:Date.now()+(Number(e.expires_in)||3600)*1e3}),r}function cp(t,e){if(Kr.has(e))return Kr.get(e);let n=(async()=>{let r=await Ea(e);if(!r||!r.refreshToken)return null;try{let o=await Jr(Xr(t),{client_id:t.clientId,grant_type:"refresh_token",refresh_token:r.refreshToken,scope:yi(t)},r.origin?{Origin:r.origin}:null);return await bi(e,o,r),Sn.get(e).token}catch(o){if(o.oauthError==="invalid_grant"||o.oauthError==="interaction_required"){let i=await mp(t,e,r);return i||(await xa(e),null)}throw o}})().finally(()=>Kr.delete(e));return Kr.set(e,n),n}function lp(t){let e=Date.now();e-(fi.get(t.name)||0)<Zu||(fi.set(t.name,e),gt.window.showWarningMessage(`EFx: Sign-in required for "${t.name}".`,"Sign In").then(n=>{n==="Sign In"&&gt.commands.executeCommand("efx.signIn",t.name)}))}async function Da(t,e={}){if(!It)throw new Error("auth.init(context) was not called");let n=await It.get(Qr(t.name,"apiKey"))||"";if(en(t)==="basic"){let a=await It.get(Qr(t.name,"password"));if(!a)throw Zr(`No password stored for EFx profile "${t.name}" (EFx: Profile Settings \u2192 Authentication).`,"no-password");return ba(t.username,a,n)}gi(t);let r=eo(t);e.retry&&Sn.delete(r);let o=Sn.get(r),i=o&&o.expiresAt-Date.now()>ep?o.token:null;if(i||(i=await cp(t,r)),!i)throw lp(t),op(t);let s={Authorization:`Bearer ${i}`};return n&&(s["x-api-key"]=n),s}function dp(t){let e=new URLSearchParams(t.query),n=e.get("state")||"",r=Cn.get(n);if(!r){gt.window.showWarningMessage("EFx: Ignored a sign-in link that doesn't match a sign-in in progress.");return}Cn.delete(n),clearTimeout(r.timer),e.get("error")?r.reject(new Error((e.get("error_description")||e.get("error")).split(/\r?\n/)[0])):e.get("code")?r.resolve(e.get("code")):r.reject(new Error("Microsoft's redirect had no code."))}function Ca(t,e){let n=pi(Gr.randomBytes(32)),r=pi(Gr.createHash("sha256").update(n).digest()),o=pi(Gr.randomBytes(16)),i=va(t),s=i||wa(),a=Object.entries({client_id:t.clientId,response_type:"code",redirect_uri:s,response_mode:"query",scope:yi(t),state:o,code_challenge:r,code_challenge_method:"S256",prompt:e}).map(([l,u])=>`${l}=${encodeURIComponent(u)}`).join("&");return{url:`${ma}/${encodeURIComponent(t.tenantId)}/oauth2/v2.0/authorize?${a}`,verifier:n,state:o,redirect:s,landing:i}}function Sa(t,e){let n;try{n=ip(t)}catch{throw new Error("Couldn't read the sign-in redirect.")}if(n.get("error"))throw Zr((n.get("error_description")||n.get("error")).split(/\r?\n/)[0],n.get("error"));if(n.get("state")!==e.state)throw new Error("The sign-in redirect didn't match this sign-in. Run Sign In again.");if(!n.get("code"))throw new Error("Microsoft's redirect had no code.");return n.get("code")}async function Aa(t,e,n){let r={client_id:t.clientId,grant_type:"authorization_code",code:e,redirect_uri:n.redirect,code_verifier:n.verifier,scope:yi(t)};if(!n.landing)return Jr(Xr(t),r);let o=new URL(n.landing).origin;try{let i=await Jr(Xr(t),r,{Origin:o});return i._origin=o,i}catch(i){if(!/9002326/.test(i.message))throw i;return Jr(Xr(t),r)}}async function up(t){if(en(t)!=="entra")throw new Error(`"${t.name}" uses Basic auth \u2014 nothing to sign in to.`);gi(t);let e=eo(t),n=Ca(t,"select_account"),r;mi++;try{r=n.landing?Sa(await fp(n,t),n):await pp(n,t)}finally{mi--}let o=await Aa(t,r,n),i=await bi(e,o,null);return fi.delete(t.name),Yr.delete(e),i.account||"your Microsoft account"}function pp(t,e){return gt.window.withProgress({location:gt.ProgressLocation.Notification,title:`EFx: Finish signing in to "${e.name}" in your browser\u2026`,cancellable:!0},(n,r)=>new Promise((o,i)=>{let s=setTimeout(()=>{Cn.delete(t.state),i(new Error("Sign-in timed out."))},ha);Cn.set(t.state,{resolve:o,reject:i,timer:s}),r.onCancellationRequested(()=>{clearTimeout(s),Cn.delete(t.state),i(new Error("Sign-in was cancelled."))}),gt.env.openExternal(gt.Uri.parse(t.url,!0)).then(a=>{a||(clearTimeout(s),Cn.delete(t.state),i(new Error("Couldn't open the browser.")))})}))}function fp(t,e){let n=ui();return gt.window.withProgress({location:gt.ProgressLocation.Notification,title:`EFx: Sign in to "${e.name}" in the sign-in window\u2026`,cancellable:!0},(r,o)=>{let i=n.open({mode:"window",url:t.url,redirectPrefix:t.landing,userDataDir:ga,timeoutMs:ha});return o.onCancellationRequested(()=>i.close()),i.done})}async function mp(t,e,n){let r=va(t);if(!r||mi>0||Date.now()-(Yr.get(e)||0)<np)return null;let o=Ca(t,"none");try{let i=await ui().capture({mode:"silent",url:o.url,redirectPrefix:r,userDataDir:ga,timeoutMs:tp}),s=await Aa(t,Sa(i,o),o);return await bi(e,s,n),Yr.delete(e),Sn.get(e).token}catch(i){return console.log(`EFx: hidden sign-in renewal for "${t.name}" needs you \u2014 ${i.message}`),Yr.set(e,Date.now()),null}}async function hp(t){en(t)==="entra"&&(gi(t),await xa(eo(t)))}async function gp(t){if(en(t)!=="entra")return{state:"n/a"};if(hi(t))return{state:"login-required",error:"Entra settings incomplete"};let e=await Ea(eo(t));return e&&e.refreshToken?{state:"ok",account:e.account}:{state:"login-required"}}async function yp(t){return en(t)!=="basic"||It&&await It.get(Qr(t.name,"password"))?null:`No password stored for "${t.name}". Set it in EFx: Profile Settings.`}function bp(t,e){let n=en(t)==="entra";return{serverUrl:t.serverUrl,company:e,username:t.username,authType:n?"entra":"basic",retry401:n,authHeaders:r=>Da(t,r)}}function wp({serverUrl:t,company:e,username:n,password:r,apiKey:o}){return{serverUrl:t,company:e,username:n,authType:"basic",retry401:!1,authHeaders:async()=>ba(n,r,o||"")}}ka.exports={init:rp,secretKey:Qr,authTypeOf:en,entraFieldProblem:hi,getAuthHeader:Da,signIn:up,signOut:hp,handleRedirect:dp,getAuthState:gp,preflight:yp,redirectUri:wa,clientConfig:bp,draftBasicConfig:wp}});var nn=se(Ue=>{"use strict";function vp(t,e,n){if(n===void 0&&(n=Array.prototype),t&&typeof n.find=="function")return n.find.call(t,e);for(var r=0;r<t.length;r++)if(tn(t,r)){var o=t[r];if(e.call(void 0,o,r,t))return o}}function An(t,e){return e===void 0&&(e=Object),e&&typeof e.getOwnPropertyDescriptors=="function"&&(t=e.create(null,e.getOwnPropertyDescriptors(t))),e&&typeof e.freeze=="function"?e.freeze(t):t}function tn(t,e){return Object.prototype.hasOwnProperty.call(t,e)}function Ep(t,e){if(t===null||typeof t!="object")throw new TypeError("target is not an object");for(var n in e)tn(e,n)&&(t[n]=e[n]);return t}var Ia=An({allowfullscreen:!0,async:!0,autofocus:!0,autoplay:!0,checked:!0,controls:!0,default:!0,defer:!0,disabled:!0,formnovalidate:!0,hidden:!0,ismap:!0,itemscope:!0,loop:!0,multiple:!0,muted:!0,nomodule:!0,novalidate:!0,open:!0,playsinline:!0,readonly:!0,required:!0,reversed:!0,selected:!0});function xp(t){return tn(Ia,t.toLowerCase())}var Ta=An({area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function Dp(t){return tn(Ta,t.toLowerCase())}var lr=An({script:!1,style:!1,textarea:!0,title:!0});function Cp(t){var e=t.toLowerCase();return tn(lr,e)&&!lr[e]}function Sp(t){var e=t.toLowerCase();return tn(lr,e)&&lr[e]}function $a(t){return t===dr.HTML}function Ap(t){return $a(t)||t===dr.XML_XHTML_APPLICATION}var dr=An({HTML:"text/html",XML_APPLICATION:"application/xml",XML_TEXT:"text/xml",XML_XHTML_APPLICATION:"application/xhtml+xml",XML_SVG_IMAGE:"image/svg+xml"}),kp=Object.keys(dr).map(function(t){return dr[t]});function Ip(t){return kp.indexOf(t)>-1}var Tp=An({HTML:"http://www.w3.org/1999/xhtml",SVG:"http://www.w3.org/2000/svg",XML:"http://www.w3.org/XML/1998/namespace",XMLNS:"http://www.w3.org/2000/xmlns/"});Ue.assign=Ep;Ue.find=vp;Ue.freeze=An;Ue.HTML_BOOLEAN_ATTRIBUTES=Ia;Ue.HTML_RAW_TEXT_ELEMENTS=lr;Ue.HTML_VOID_ELEMENTS=Ta;Ue.hasDefaultHTMLNamespace=Ap;Ue.hasOwn=tn;Ue.isHTMLBooleanAttribute=xp;Ue.isHTMLRawTextElement=Cp;Ue.isHTMLEscapableRawTextElement=Sp;Ue.isHTMLMimeType=$a;Ue.isHTMLVoidElement=Dp;Ue.isValidMimeType=Ip;Ue.MIME_TYPE=dr;Ue.NAMESPACE=Tp});var hr=se(mr=>{"use strict";var $p=nn();function Ba(t,e){t.prototype=Object.create(Error.prototype,{constructor:{value:t},name:{value:t.name,enumerable:!0,writable:e}})}var pr=$p.freeze({Error:"Error",IndexSizeError:"IndexSizeError",DomstringSizeError:"DomstringSizeError",HierarchyRequestError:"HierarchyRequestError",WrongDocumentError:"WrongDocumentError",InvalidCharacterError:"InvalidCharacterError",NoDataAllowedError:"NoDataAllowedError",NoModificationAllowedError:"NoModificationAllowedError",NotFoundError:"NotFoundError",NotSupportedError:"NotSupportedError",InUseAttributeError:"InUseAttributeError",InvalidStateError:"InvalidStateError",SyntaxError:"SyntaxError",InvalidModificationError:"InvalidModificationError",NamespaceError:"NamespaceError",InvalidAccessError:"InvalidAccessError",ValidationError:"ValidationError",TypeMismatchError:"TypeMismatchError",SecurityError:"SecurityError",NetworkError:"NetworkError",AbortError:"AbortError",URLMismatchError:"URLMismatchError",QuotaExceededError:"QuotaExceededError",TimeoutError:"TimeoutError",InvalidNodeTypeError:"InvalidNodeTypeError",DataCloneError:"DataCloneError",EncodingError:"EncodingError",NotReadableError:"NotReadableError",UnknownError:"UnknownError",ConstraintError:"ConstraintError",DataError:"DataError",TransactionInactiveError:"TransactionInactiveError",ReadOnlyError:"ReadOnlyError",VersionError:"VersionError",OperationError:"OperationError",NotAllowedError:"NotAllowedError",OptOutError:"OptOutError"}),La=Object.keys(pr);function Oa(t){return typeof t=="number"&&t>=1&&t<=25}function Np(t){return typeof t=="string"&&t.substring(t.length-pr.Error.length)===pr.Error}function fr(t,e){Oa(t)?(this.name=La[t],this.message=e||""):(this.message=t,this.name=Np(e)?e:pr.Error),Error.captureStackTrace&&Error.captureStackTrace(this,fr)}Ba(fr,!0);Object.defineProperties(fr.prototype,{code:{enumerable:!0,get:function(){var t=La.indexOf(this.name);return Oa(t)?t:0}}});var Fa={INDEX_SIZE_ERR:1,DOMSTRING_SIZE_ERR:2,HIERARCHY_REQUEST_ERR:3,WRONG_DOCUMENT_ERR:4,INVALID_CHARACTER_ERR:5,NO_DATA_ALLOWED_ERR:6,NO_MODIFICATION_ALLOWED_ERR:7,NOT_FOUND_ERR:8,NOT_SUPPORTED_ERR:9,INUSE_ATTRIBUTE_ERR:10,INVALID_STATE_ERR:11,SYNTAX_ERR:12,INVALID_MODIFICATION_ERR:13,NAMESPACE_ERR:14,INVALID_ACCESS_ERR:15,VALIDATION_ERR:16,TYPE_MISMATCH_ERR:17,SECURITY_ERR:18,NETWORK_ERR:19,ABORT_ERR:20,URL_MISMATCH_ERR:21,QUOTA_EXCEEDED_ERR:22,TIMEOUT_ERR:23,INVALID_NODE_TYPE_ERR:24,DATA_CLONE_ERR:25},wi=Object.entries(Fa);for(ur=0;ur<wi.length;ur++)Na=wi[ur][0],fr[Na]=wi[ur][1];var Na,ur;function vi(t,e,n){this.message=t,this.locator=e,this.cause=n,Error.captureStackTrace&&Error.captureStackTrace(this,vi)}Ba(vi);mr.DOMException=fr;mr.DOMExceptionName=pr;mr.ExceptionCode=Fa;mr.ParseError=vi});var ki=se(re=>{"use strict";function qa(t){try{typeof t!="function"&&(t=RegExp);var e=new t("\u{1D306}","u").exec("\u{1D306}");return!!e&&e[0].length===2}catch{}return!1}var Tn=qa();function Ut(t){if(t.source[0]!=="[")throw new Error(t+" can not be used with chars");return t.source.slice(1,t.source.lastIndexOf("]"))}function kn(t,e){if(t.source[0]!=="[")throw new Error("/"+t.source+"/ can not be used with chars_without");if(!e||typeof e!="string")throw new Error(JSON.stringify(e)+" is not a valid search");if(t.source.indexOf(e)===-1)throw new Error('"'+e+'" is not is /'+t.source+"/");if(e==="-"&&t.source.indexOf(e)!==1)throw new Error('"'+e+'" is not at the first postion of /'+t.source+"/");return new RegExp(t.source.replace(e,""),Tn?"u":"")}function ie(t){var e=this;return new RegExp(Array.prototype.slice.call(arguments).map(function(n){var r=typeof n=="string";if(r&&e===void 0&&n==="|")throw new Error("use regg instead of reg to wrap expressions with `|`!");return r?n:n.source}).join(""),Tn?"u":"")}function te(t){if(arguments.length===0)throw new Error("no parameters provided");return ie.apply(te,["(?:"].concat(Array.prototype.slice.call(arguments),[")"]))}var Bp="\uFFFD",qt=/[-\x09\x0A\x0D\x20-\x2C\x2E-\uD7FF\uE000-\uFFFD]/;Tn&&(qt=ie("[",Ut(qt),"\\u{10000}-\\u{10FFFF}","]"));var Lp=new RegExp("[^"+Ut(qt)+"]",Tn?"u":""),to=/[\x20\x09\x0D\x0A]/,Op=Ut(to),me=ie(to,"+"),Se=ie(to,"*"),gr=/[:_a-zA-Z\xC0-\xD6\xD8-\xF6\xF8-\u02FF\u0370-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/;Tn&&(gr=ie("[",Ut(gr),"\\u{10000}-\\u{10FFFF}","]"));var Fp=Ut(gr),Di=ie("[",Fp,Ut(/[-.0-9\xB7]/),Ut(/[\u0300-\u036F\u203F-\u2040]/),"]"),ot=ie(gr,Di,"*"),_p=ie("^",ot,"$"),_a=ie(Di,"+"),Mp=ie("&",ot,";"),Pp=te(/&#[0-9]+;|&#x[0-9a-fA-F]+;/),yr=te(Mp,"|",Pp),br=ie("%",ot,";"),Ci=te(ie('"',te(/[^%&"]/,"|",br,"|",yr),"*",'"'),"|",ie("'",te(/[^%&']/,"|",br,"|",yr),"*","'")),Rp=te('"',te(/[^<&"]/,"|",yr),"*",'"',"|","'",te(/[^<&']/,"|",yr),"*","'"),Up=kn(gr,":"),qp=kn(Di,":"),Ei=ie(Up,qp,"*"),jp=ie("^",Ei,"$"),wr=ie(Ei,te(":",Ei),"?"),Wp=ie("^",wr,"$"),Hp=ie("(",wr,")"),In=te(/"[^"]*"|'[^']*'/),Vp=ie(/^<\?/,"(",ot,")",te(me,"(?!",to,")(",qt,"*?)"),"?",/\?>/),Ma=/[\x20\x0D\x0Aa-zA-Z0-9-'()+,./:=?;!*#@$_%]/,vr=te('"',Ma,'*"',"|","'",kn(Ma,"'"),"*'"),ja="<!--",Wa="-->",zp=ie(ja,te(kn(qt,"-"),"|",ie("-",kn(qt,"-"))),"*",Wa),Pa="#PCDATA",Kp=te(ie(/\(/,Se,Pa,te(Se,/\|/,Se,wr),"*",Se,/\)\*/),"|",ie(/\(/,Se,Pa,Se,/\)/)),Gp=/[?*+]?/,Yp=ie(/\([^>]+\)/,Gp),Jp=te("EMPTY","|","ANY","|",Kp,"|",Yp),Xp="<!ELEMENT",Qp=ie(Xp,me,te(wr,"|",br),me,te(Jp,"|",br),Se,">"),Zp=ie("NOTATION",me,/\(/,Se,ot,te(Se,/\|/,Se,ot),"*",Se,/\)/),ef=ie(/\(/,Se,_a,te(Se,/\|/,Se,_a),"*",Se,/\)/),tf=te(Zp,"|",ef),nf=te(/CDATA|ID|IDREF|IDREFS|ENTITY|ENTITIES|NMTOKEN|NMTOKENS/,"|",tf),rf=te(/#REQUIRED|#IMPLIED/,"|",te(te("#FIXED",me),"?",Rp)),of=te(me,ot,me,nf,me,rf),sf="<!ATTLIST",af=ie(sf,me,ot,of,"*",Se,">"),xi="about:legacy-compat",cf=te('"'+xi+'"',"|","'"+xi+"'"),Si="SYSTEM",no="PUBLIC",ro=te(te(Si,me,In),"|",te(no,me,vr,me,In)),lf=ie("^",te(te(Si,me,"(?<SystemLiteralOnly>",In,")"),"|",te(no,me,"(?<PubidLiteral>",vr,")",me,"(?<SystemLiteral>",In,")"))),df=ie("^",vr,"$"),uf=ie("^",In,"$"),pf=te(me,"NDATA",me,ot),ff=te(Ci,"|",te(ro,pf,"?")),Ha="<!ENTITY",mf=ie(Ha,me,ot,me,ff,Se,">"),hf=te(Ci,"|",ro),gf=ie(Ha,me,"%",me,ot,me,hf,Se,">"),yf=te(mf,"|",gf),bf=ie(no,me,vr),wf=ie("<!NOTATION",me,ot,me,te(ro,"|",bf),Se,">"),Ai=ie(Se,"=",Se),Ra=/1[.]\d+/,vf=ie(me,"version",Ai,te("'",Ra,"'","|",'"',Ra,'"')),Ua=/[A-Za-z][-A-Za-z0-9._]*/,Ef=te(me,"encoding",Ai,te('"',Ua,'"',"|","'",Ua,"'")),xf=te(me,"standalone",Ai,te("'",te("yes","|","no"),"'","|",'"',te("yes","|","no"),'"')),Df=ie(/^<\?xml/,vf,Ef,"?",xf,"?",Se,/\?>/),Cf="<!DOCTYPE",Sf="<![CDATA[",Af="]]>",kf=/<!\[CDATA\[/,If=/\]\]>/,Tf=ie(qt,"*?",If),$f=ie(kf,Tf);re.chars=Ut;re.chars_without=kn;re.detectUnicodeSupport=qa;re.reg=ie;re.regg=te;re.ABOUT_LEGACY_COMPAT=xi;re.ABOUT_LEGACY_COMPAT_SystemLiteral=cf;re.AttlistDecl=af;re.CDATA_START=Sf;re.CDATA_END=Af;re.CDSect=$f;re.Char=qt;re.Comment=zp;re.COMMENT_START=ja;re.COMMENT_END=Wa;re.DOCTYPE_DECL_START=Cf;re.elementdecl=Qp;re.EntityDecl=yf;re.EntityValue=Ci;re.ExternalID=ro;re.ExternalID_match=lf;re.Name=ot;re.Name_exact=_p;re.NCName_exact=jp;re.NotationDecl=wf;re.Reference=yr;re.PEReference=br;re.PI=Vp;re.PUBLIC=no;re.PubidLiteral=vr;re.PubidLiteral_match=df;re.QName=wr;re.QName_exact=Wp;re.QName_group=Hp;re.S=me;re.SChar_s=Op;re.S_OPT=Se;re.SYSTEM=Si;re.SystemLiteral=In;re.SystemLiteral_match=uf;re.InvalidChar=Lp;re.UNICODE_REPLACEMENT_CHARACTER=Bp;re.UNICODE_SUPPORT=Tn;re.XMLDecl=Df});var Mi=se(Te=>{"use strict";var ct=nn(),bt=ct.find,Nf=ct.hasDefaultHTMLNamespace,Nn=ct.hasOwn,Bf=ct.isHTMLMimeType,Lf=ct.isHTMLRawTextElement,Of=ct.isHTMLVoidElement,Er=ct.MIME_TYPE,wt=ct.NAMESPACE,Ke=Symbol(),Xa=hr(),J=Xa.DOMException,ze=Xa.DOMExceptionName,Ie=ki();function Xe(t){if(t!==Ke)throw new TypeError("Illegal constructor")}function Ff(t){return t!==""}function _f(t){return t?t.split(/[\t\n\f\r ]+/).filter(Ff):[]}function Mf(t,e){return Nn(t,e)||(t[e]=!0),t}function Va(t){if(!t)return[];var e=_f(t);return Object.keys(e.reduce(Mf,{}))}function Pf(t){return function(e){return t&&t.indexOf(e)!==-1}}function Qa(t){if(!Ie.QName_exact.test(t))throw new J(J.INVALID_CHARACTER_ERR,'invalid character in qualified name "'+t+'"')}function Ti(t,e){Qa(e),t=t||null;var n=null,r=e;if(e.indexOf(":")>=0){var o=e.split(":");n=o[0],r=o[1]}if(n!==null&&t===null)throw new J(J.NAMESPACE_ERR,"prefix is non-null and namespace is null");if(n==="xml"&&t!==ct.NAMESPACE.XML)throw new J(J.NAMESPACE_ERR,'prefix is "xml" and namespace is not the XML namespace');if((n==="xmlns"||e==="xmlns")&&t!==ct.NAMESPACE.XMLNS)throw new J(J.NAMESPACE_ERR,'either qualifiedName or prefix is "xmlns" and namespace is not the XMLNS namespace');if(t===ct.NAMESPACE.XMLNS&&n!=="xmlns"&&e!=="xmlns")throw new J(J.NAMESPACE_ERR,'namespace is the XMLNS namespace and neither qualifiedName nor prefix is "xmlns"');return[t,n,r]}function On(t,e){for(var n in t)Nn(t,n)&&(e[n]=t[n])}function Qe(t,e){var n=t.prototype;if(!(n instanceof e)){let r=function(){};r.prototype=e.prototype,r=new r,On(n,r),t.prototype=n=r}n.constructor!=t&&(typeof t!="function"&&console.error("unknown Class:"+t),n.constructor=t)}var Ze={},at=Ze.ELEMENT_NODE=1,Bn=Ze.ATTRIBUTE_NODE=2,xr=Ze.TEXT_NODE=3,Za=Ze.CDATA_SECTION_NODE=4,ec=Ze.ENTITY_REFERENCE_NODE=5,Rf=Ze.ENTITY_NODE=6,$i=Ze.PROCESSING_INSTRUCTION_NODE=7,Ni=Ze.COMMENT_NODE=8,$n=Ze.DOCUMENT_NODE=9,tc=Ze.DOCUMENT_TYPE_NODE=10,jt=Ze.DOCUMENT_FRAGMENT_NODE=11,Uf=Ze.NOTATION_NODE=12,ke=ct.freeze({DOCUMENT_POSITION_DISCONNECTED:1,DOCUMENT_POSITION_PRECEDING:2,DOCUMENT_POSITION_FOLLOWING:4,DOCUMENT_POSITION_CONTAINS:8,DOCUMENT_POSITION_CONTAINED_BY:16,DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC:32});function nc(t,e){if(e.length<t.length)return nc(e,t);var n=null;for(var r in t){if(t[r]!==e[r])return n;n=t[r]}return n}function za(t){return t.guid||(t.guid=Math.random()),t.guid}function Le(){}Le.prototype={length:0,item:function(t){return t>=0&&t<this.length?this[t]:null},toString:function(t){var e;typeof t=="function"?e={requireWellFormed:!1,splitCDATASections:!0,nodeFilter:t}:t?e={requireWellFormed:!!t.requireWellFormed,splitCDATASections:t.splitCDATASections!==!1,nodeFilter:t.nodeFilter||null}:e={requireWellFormed:!1,splitCDATASections:!0,nodeFilter:null};for(var n=[],r=0;r<this.length;r++)_i(this[r],n,null,e);return n.join("")},filter:function(t){return Array.prototype.filter.call(this,t)},indexOf:function(t){return Array.prototype.indexOf.call(this,t)}};Le.prototype[Symbol.iterator]=function(){var t=this,e=0;return{next:function(){return e<t.length?{value:t[e++],done:!1}:{done:!0}},return:function(){return{done:!0}}}};function yt(t,e){this._node=t,this._refresh=e,ao(this)}function ao(t){var e=t._node._inc||t._node.ownerDocument._inc;if(t._inc!==e){var n=t._refresh(t._node);if(fc(t,"length",n.length),!t.$$length||n.length<t.$$length)for(var r=n.length;r in t;r++)Nn(t,r)&&delete t[r];On(n,t),t._inc=e}}yt.prototype.item=function(t){return ao(this),this[t]||null};Qe(yt,Le);function Ln(){this._nsIndex=Object.create(null),this._noNsIndex=Object.create(null)}function rc(t,e){for(var n=0;n<t.length;){if(t[n]===e)return n;n++}}function Bi(t,e,n){if(!e)return t._noNsIndex;var r=t._nsIndex[e];return!r&&n&&(r=t._nsIndex[e]=Object.create(null)),r}function qf(t,e,n){var r=Bi(t,e,!1),o=r&&r[n];return o||null}function jf(t,e){Bi(t,e.namespaceURI,!0)[e.localName]=e}function Wf(t,e){var n=Bi(t,e.namespaceURI,!1);n&&delete n[e.localName]}function Hf(t,e,n,r){if(r?e[rc(e,r)]=n:(e[e.length]=n,e.length++),jf(e,n),t){n.ownerElement=t;var o=t.ownerDocument;o&&(r&&sc(o,t,r),Vf(o,t,n))}}function Ka(t,e,n){var r=rc(e,n);if(r>=0){for(var o=e.length-1;r<=o;)e[r]=e[++r];if(e.length=o,Wf(e,n),t){var i=t.ownerDocument;i&&sc(i,t,n),n.ownerElement=null}}}Ln.prototype={length:0,item:Le.prototype.item,getNamedItem:function(t){this._ownerElement&&this._ownerElement._isInHTMLDocumentAndNamespace()&&(t=t.toLowerCase());for(var e=0;e<this.length;){var n=this[e];if(n.nodeName===t)return n;e++}return null},setNamedItem:function(t){var e=t.ownerElement;if(e&&e!==this._ownerElement)throw new J(J.INUSE_ATTRIBUTE_ERR);var n=qf(this,t.namespaceURI,t.localName);return n===t?t:(Hf(this._ownerElement,this,t,n),n)},setNamedItemNS:function(t){return this.setNamedItem(t)},removeNamedItem:function(t){var e=this.getNamedItem(t);if(!e)throw new J(J.NOT_FOUND_ERR,t);return Ka(this._ownerElement,this,e),e},removeNamedItemNS:function(t,e){var n=this.getNamedItemNS(t,e);if(!n)throw new J(J.NOT_FOUND_ERR,t?t+" : "+e:e);return Ka(this._ownerElement,this,n),n},getNamedItemNS:function(t,e){t||(t=null);for(var n=0;n<this.length;){var r=this[n];if(r.localName===e&&r.namespaceURI===t)return r;n++}return null}};Ln.prototype[Symbol.iterator]=function(){var t=this,e=0;return{next:function(){return e<t.length?{value:t[e++],done:!1}:{done:!0}},return:function(){return{done:!0}}}};function oc(){}oc.prototype={hasFeature:function(t,e){return!0},createDocument:function(t,e,n){var r=Er.XML_APPLICATION;t===wt.HTML?r=Er.XML_XHTML_APPLICATION:t===wt.SVG&&(r=Er.XML_SVG_IMAGE);var o=new $t(Ke,{contentType:r});if(o.implementation=this,o.childNodes=new Le,o.doctype=n||null,n&&o.appendChild(n),e){var i=o.createElementNS(t,e);o.appendChild(i)}return o},createDocumentType:function(t,e,n,r){Qa(t);var o=new uo(Ke);return o.name=t,o.nodeName=t,o.publicId=e||"",o.systemId=n||"",o.internalSubset=r||"",o.childNodes=new Le,o},createHTMLDocument:function(t){var e=new $t(Ke,{contentType:Er.HTML});if(e.implementation=this,e.childNodes=new Le,t!==!1){e.doctype=this.createDocumentType("html"),e.doctype.ownerDocument=e,e.appendChild(e.doctype);var n=e.createElement("html");e.appendChild(n);var r=e.createElement("head");if(n.appendChild(r),typeof t=="string"){var o=e.createElement("title");o.appendChild(e.createTextNode(t)),r.appendChild(o)}n.appendChild(e.createElement("body"))}return e}};function de(t){Xe(t)}de.prototype={firstChild:null,lastChild:null,previousSibling:null,nextSibling:null,parentNode:null,get parentElement(){return this.parentNode&&this.parentNode.nodeType===this.ELEMENT_NODE?this.parentNode:null},childNodes:null,ownerDocument:null,nodeValue:null,namespaceURI:null,prefix:null,localName:null,baseURI:"about:blank",get isConnected(){var t=this.getRootNode();return t&&t.nodeType===t.DOCUMENT_NODE},contains:function(t){if(!t)return!1;var e=t;do{if(this===e)return!0;e=e.parentNode}while(e);return!1},getRootNode:function(t){var e=this;do{if(!e.parentNode)return e;e=e.parentNode}while(e)},isEqualNode:function(t){if(!t)return!1;for(var e=[{node:this,other:t}];e.length>0;){var n=e.pop(),r=n.node,o=n.other;if(r.nodeType!==o.nodeType)return!1;switch(r.nodeType){case r.DOCUMENT_TYPE_NODE:if(r.name!==o.name||r.publicId!==o.publicId||r.systemId!==o.systemId)return!1;break;case r.ELEMENT_NODE:if(r.namespaceURI!==o.namespaceURI||r.prefix!==o.prefix||r.localName!==o.localName||r.attributes.length!==o.attributes.length)return!1;for(var i=0;i<r.attributes.length;i++){var s=r.attributes.item(i),a=o.getAttributeNodeNS(s.namespaceURI,s.localName);if(!a)return!1;e.push({node:s,other:a})}break;case r.ATTRIBUTE_NODE:if(r.namespaceURI!==o.namespaceURI||r.localName!==o.localName||r.value!==o.value)return!1;break;case r.PROCESSING_INSTRUCTION_NODE:if(r.target!==o.target||r.data!==o.data)return!1;break;case r.TEXT_NODE:case r.CDATA_SECTION_NODE:case r.COMMENT_NODE:if(r.data!==o.data)return!1;break}if(r.childNodes.length!==o.childNodes.length)return!1;for(var i=r.childNodes.length-1;i>=0;i--)e.push({node:r.childNodes[i],other:o.childNodes[i]})}return!0},isSameNode:function(t){return this===t},insertBefore:function(t,e){return so(this,t,e)},replaceChild:function(t,e){so(this,t,e,lc),e&&this.removeChild(e)},removeChild:function(t){return ac(this,t)},appendChild:function(t){return this.insertBefore(t,null)},hasChildNodes:function(){return this.firstChild!=null},cloneNode:function(t){return pc(this.ownerDocument||this,this,t)},normalize:function(){qe(this,null,{enter:function(t){for(var e=t.firstChild;e;){var n=e.nextSibling;if(n!==null&&n.nodeType===xr&&e.nodeType===xr){for(var r=[],o=n;o!==null&&o.nodeType===xr;)r.push(o.data),o=o.nextSibling;for(var i=e.nextSibling;i!==o;){var s=i.nextSibling;i.parentNode=null,i.previousSibling=null,i.nextSibling=null,i=s}e.nextSibling=o,o!==null?o.previousSibling=e:t.lastChild=e,e.appendData(r.join("")),Li(t.ownerDocument,t),e=o}else e=n}return!0}})},isSupported:function(t,e){return this.ownerDocument.implementation.hasFeature(t,e)},lookupPrefix:function(t){for(var e=this;e;){var n=e._nsMap;if(n){for(var r in n)if(Nn(n,r)&&n[r]===t)return r}e=e.nodeType==Bn?e.ownerDocument:e.parentNode}return null},lookupNamespaceURI:function(t){for(var e=this;e;){var n=e._nsMap;if(n&&Nn(n,t))return n[t];e=e.nodeType==Bn?e.ownerDocument:e.parentNode}return null},isDefaultNamespace:function(t){var e=this.lookupPrefix(t);return e==null},compareDocumentPosition:function(t){if(this===t)return 0;var e=t,n=this,r=null,o=null;if(e instanceof rn&&(r=e,e=r.ownerElement),n instanceof rn&&(o=n,n=o.ownerElement,r&&e&&n===e))for(var i=0,s;s=n.attributes[i];i++){if(s===r)return ke.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC+ke.DOCUMENT_POSITION_PRECEDING;if(s===o)return ke.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC+ke.DOCUMENT_POSITION_FOLLOWING}if(!e||!n||n.ownerDocument!==e.ownerDocument)return ke.DOCUMENT_POSITION_DISCONNECTED+ke.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC+(za(n.ownerDocument)>za(e.ownerDocument)?ke.DOCUMENT_POSITION_FOLLOWING:ke.DOCUMENT_POSITION_PRECEDING);if(o&&e===n)return ke.DOCUMENT_POSITION_CONTAINS+ke.DOCUMENT_POSITION_PRECEDING;if(r&&e===n)return ke.DOCUMENT_POSITION_CONTAINED_BY+ke.DOCUMENT_POSITION_FOLLOWING;for(var a=[],c=e.parentNode;c;){if(!o&&c===n)return ke.DOCUMENT_POSITION_CONTAINED_BY+ke.DOCUMENT_POSITION_FOLLOWING;a.push(c),c=c.parentNode}a.reverse();for(var l=[],u=n.parentNode;u;){if(!r&&u===e)return ke.DOCUMENT_POSITION_CONTAINS+ke.DOCUMENT_POSITION_PRECEDING;l.push(u),u=u.parentNode}l.reverse();var p=nc(a,l);for(var y in p.childNodes){var A=p.childNodes[y];if(A===n)return ke.DOCUMENT_POSITION_FOLLOWING;if(A===e)return ke.DOCUMENT_POSITION_PRECEDING;if(l.indexOf(A)>=0)return ke.DOCUMENT_POSITION_FOLLOWING;if(a.indexOf(A)>=0)return ke.DOCUMENT_POSITION_PRECEDING}return 0}};function ic(t){return t=="<"&&"&lt;"||t==">"&&"&gt;"||t=="&"&&"&amp;"||t=='"'&&"&quot;"||"&#"+t.charCodeAt()+";"}On(Ze,de);On(Ze,de.prototype);On(ke,de);On(ke,de.prototype);function io(t,e){qe(t,null,{enter:function(n){return e(n)?qe.STOP:!0}})}function qe(t,e,n){for(var r=[{node:t,context:e,phase:qe.ENTER}];r.length>0;){var o=r.pop();if(o.phase===qe.ENTER){var i=n.enter(o.node,o.context);if(i===qe.STOP)return qe.STOP;if(r.push({node:o.node,context:i,phase:qe.EXIT}),i==null)continue;for(var s=o.node.lastChild;s;)r.push({node:s,context:i,phase:qe.ENTER}),s=s.previousSibling}else n.exit&&n.exit(o.node,o.context)}}qe.STOP=Symbol("walkDOM.STOP");qe.ENTER=0;qe.EXIT=1;function $t(t,e){Xe(t);var n=e||{};this.ownerDocument=this,this.contentType=n.contentType||Er.XML_APPLICATION,this.type=Bf(this.contentType)?"html":"xml"}function Vf(t,e,n){t&&t._inc++;var r=n.namespaceURI;r===wt.XMLNS&&(e._nsMap[n.prefix?n.localName:""]=n.value)}function sc(t,e,n,r){t&&t._inc++;var o=n.namespaceURI;o===wt.XMLNS&&delete e._nsMap[n.prefix?n.localName:""]}function Li(t,e,n){if(t&&t._inc){t._inc++;var r=e.childNodes;if(n&&!n.nextSibling)r[r.length++]=n;else{for(var o=e.firstChild,i=0;o;)r[i++]=o,o=o.nextSibling;r.length=i,delete r[r.length]}}}function ac(t,e){if(t!==e.parentNode)throw new J(J.NOT_FOUND_ERR,"child's parent is not parent");var n=e.previousSibling,r=e.nextSibling;return n?n.nextSibling=r:t.firstChild=r,r?r.previousSibling=n:t.lastChild=n,Li(t.ownerDocument,t),e.parentNode=null,e.previousSibling=null,e.nextSibling=null,e}function zf(t){return t&&(t.nodeType===de.DOCUMENT_NODE||t.nodeType===de.DOCUMENT_FRAGMENT_NODE||t.nodeType===de.ELEMENT_NODE)}function Kf(t){return t&&(t.nodeType===de.CDATA_SECTION_NODE||t.nodeType===de.COMMENT_NODE||t.nodeType===de.DOCUMENT_FRAGMENT_NODE||t.nodeType===de.DOCUMENT_TYPE_NODE||t.nodeType===de.ELEMENT_NODE||t.nodeType===de.PROCESSING_INSTRUCTION_NODE||t.nodeType===de.TEXT_NODE)}function Wt(t){return t&&t.nodeType===de.DOCUMENT_TYPE_NODE}function Tt(t){return t&&t.nodeType===de.ELEMENT_NODE}function cc(t){return t&&t.nodeType===de.TEXT_NODE}function Ga(t,e){var n=t.childNodes||[];if(bt(n,Tt)||Wt(e))return!1;var r=bt(n,Wt);return!(e&&r&&n.indexOf(r)>n.indexOf(e))}function Ya(t,e){var n=t.childNodes||[];function r(i){return Tt(i)&&i!==e}if(bt(n,r))return!1;var o=bt(n,Wt);return!(e&&o&&n.indexOf(o)>n.indexOf(e))}function Gf(t,e,n){if(!zf(t))throw new J(J.HIERARCHY_REQUEST_ERR,"Unexpected parent node type "+t.nodeType);if(n&&n.parentNode!==t)throw new J(J.NOT_FOUND_ERR,"child not in parent");if(!Kf(e)||Wt(e)&&t.nodeType!==de.DOCUMENT_NODE)throw new J(J.HIERARCHY_REQUEST_ERR,"Unexpected node type "+e.nodeType+" for parent node type "+t.nodeType)}function Yf(t,e,n){var r=t.childNodes||[],o=e.childNodes||[];if(e.nodeType===de.DOCUMENT_FRAGMENT_NODE){var i=o.filter(Tt);if(i.length>1||bt(o,cc))throw new J(J.HIERARCHY_REQUEST_ERR,"More than one element or text in fragment");if(i.length===1&&!Ga(t,n))throw new J(J.HIERARCHY_REQUEST_ERR,"Element in fragment can not be inserted before doctype")}if(Tt(e)&&!Ga(t,n))throw new J(J.HIERARCHY_REQUEST_ERR,"Only one element can be added and only after doctype");if(Wt(e)){if(bt(r,Wt))throw new J(J.HIERARCHY_REQUEST_ERR,"Only one doctype is allowed");var s=bt(r,Tt);if(n&&r.indexOf(s)<r.indexOf(n))throw new J(J.HIERARCHY_REQUEST_ERR,"Doctype can only be inserted before an element");if(!n&&s)throw new J(J.HIERARCHY_REQUEST_ERR,"Doctype can not be appended since element is present")}}function lc(t,e,n){var r=t.childNodes||[],o=e.childNodes||[];if(e.nodeType===de.DOCUMENT_FRAGMENT_NODE){var i=o.filter(Tt);if(i.length>1||bt(o,cc))throw new J(J.HIERARCHY_REQUEST_ERR,"More than one element or text in fragment");if(i.length===1&&!Ya(t,n))throw new J(J.HIERARCHY_REQUEST_ERR,"Element in fragment can not be inserted before doctype")}if(Tt(e)&&!Ya(t,n))throw new J(J.HIERARCHY_REQUEST_ERR,"Only one element can be added and only after doctype");if(Wt(e)){if(bt(r,function(c){return Wt(c)&&c!==n}))throw new J(J.HIERARCHY_REQUEST_ERR,"Only one doctype is allowed");var s=bt(r,Tt);if(n&&r.indexOf(s)<r.indexOf(n))throw new J(J.HIERARCHY_REQUEST_ERR,"Doctype can only be inserted before an element")}}function so(t,e,n,r){Gf(t,e,n),t.nodeType===de.DOCUMENT_NODE&&(r||Yf)(t,e,n);var o=e.parentNode;if(o&&o.removeChild(e),e.nodeType===jt){var i=e.firstChild;if(i==null)return e;var s=e.lastChild}else i=s=e;var a=n?n.previousSibling:t.lastChild;i.previousSibling=a,s.nextSibling=n,a?a.nextSibling=i:t.firstChild=i,n==null?t.lastChild=s:n.previousSibling=s;do i.parentNode=t;while(i!==s&&(i=i.nextSibling));return Li(t.ownerDocument||t,t,e),e.nodeType==jt&&(e.firstChild=e.lastChild=null),e}$t.prototype={implementation:null,nodeName:"#document",nodeType:$n,doctype:null,documentElement:null,_inc:1,insertBefore:function(t,e){if(t.nodeType===jt){for(var n=t.firstChild;n;){var r=n.nextSibling;this.insertBefore(n,e),n=r}return t}return so(this,t,e),t.ownerDocument=this,this.documentElement===null&&t.nodeType===at&&(this.documentElement=t),t},removeChild:function(t){var e=ac(this,t);return e===this.documentElement&&(this.documentElement=null),e},replaceChild:function(t,e){so(this,t,e,lc),t.ownerDocument=this,e&&this.removeChild(e),Tt(t)&&(this.documentElement=t)},importNode:function(t,e){return Jf(this,t,e)},getElementById:function(t){var e=null;return io(this.documentElement,function(n){if(n.nodeType==at&&n.getAttribute("id")==t)return e=n,!0}),e},createElement:function(t){var e=new Nt(Ke);e.ownerDocument=this,this.type==="html"&&(t=t.toLowerCase()),Nf(this.contentType)&&(e.namespaceURI=wt.HTML),e.nodeName=t,e.tagName=t,e.localName=t,e.childNodes=new Le;var n=e.attributes=new Ln;return n._ownerElement=e,e},createDocumentFragment:function(){var t=new Fn(Ke);return t.ownerDocument=this,t.childNodes=new Le,t},createTextNode:function(t){var e=new Dr(Ke);return e.ownerDocument=this,e.childNodes=new Le,e.appendData(t),e},createComment:function(t){var e=new co(Ke);return e.ownerDocument=this,e.childNodes=new Le,e.appendData(t),e},createCDATASection:function(t){if(t.indexOf("]]>")!==-1)throw new J(J.INVALID_CHARACTER_ERR,'data contains "]]>"');var e=new lo(Ke);return e.ownerDocument=this,e.childNodes=new Le,e.appendData(t),e},createProcessingInstruction:function(t,e){var n=new fo(Ke);return n.ownerDocument=this,n.childNodes=new Le,n.nodeName=n.target=t,n.nodeValue=n.data=e,n},createAttribute:function(t){if(!Ie.QName_exact.test(t))throw new J(J.INVALID_CHARACTER_ERR,'invalid character in name "'+t+'"');return this.type==="html"&&(t=t.toLowerCase()),this._createAttribute(t)},_createAttribute:function(t){var e=new rn(Ke);return e.ownerDocument=this,e.childNodes=new Le,e.name=t,e.nodeName=t,e.localName=t,e.specified=!0,e},createEntityReference:function(t){if(!Ie.Name_exact.test(t))throw new J(J.INVALID_CHARACTER_ERR,'not a valid xml name "'+t+'"');if(this.type==="html")throw new J("document is an html document",ze.NotSupportedError);var e=new po(Ke);return e.ownerDocument=this,e.childNodes=new Le,e.nodeName=t,e},createElementNS:function(t,e){var n=Ti(t,e),r=new Nt(Ke),o=r.attributes=new Ln;return r.childNodes=new Le,r.ownerDocument=this,r.nodeName=e,r.tagName=e,r.namespaceURI=n[0],r.prefix=n[1],r.localName=n[2],o._ownerElement=r,r},createAttributeNS:function(t,e){var n=Ti(t,e),r=new rn(Ke);return r.ownerDocument=this,r.childNodes=new Le,r.nodeName=e,r.name=e,r.specified=!0,r.namespaceURI=n[0],r.prefix=n[1],r.localName=n[2],r}};Qe($t,de);function Nt(t){Xe(t),this._nsMap=Object.create(null)}Nt.prototype={nodeType:at,attributes:null,getQualifiedName:function(){return this.prefix?this.prefix+":"+this.localName:this.localName},_isInHTMLDocumentAndNamespace:function(){return this.ownerDocument.type==="html"&&this.namespaceURI===wt.HTML},hasAttributes:function(){return!!(this.attributes&&this.attributes.length)},hasAttribute:function(t){return!!this.getAttributeNode(t)},getAttribute:function(t){var e=this.getAttributeNode(t);return e?e.value:null},getAttributeNode:function(t){return this._isInHTMLDocumentAndNamespace()&&(t=t.toLowerCase()),this.attributes.getNamedItem(t)},setAttribute:function(t,e){this._isInHTMLDocumentAndNamespace()&&(t=t.toLowerCase());var n=this.getAttributeNode(t);n?n.value=n.nodeValue=""+e:(n=this.ownerDocument._createAttribute(t),n.value=n.nodeValue=""+e,this.setAttributeNode(n))},removeAttribute:function(t){var e=this.getAttributeNode(t);e&&this.removeAttributeNode(e)},setAttributeNode:function(t){return this.attributes.setNamedItem(t)},setAttributeNodeNS:function(t){return this.attributes.setNamedItemNS(t)},removeAttributeNode:function(t){return this.attributes.removeNamedItem(t.nodeName)},removeAttributeNS:function(t,e){var n=this.getAttributeNodeNS(t,e);n&&this.removeAttributeNode(n)},hasAttributeNS:function(t,e){return this.getAttributeNodeNS(t,e)!=null},getAttributeNS:function(t,e){var n=this.getAttributeNodeNS(t,e);return n?n.value:null},setAttributeNS:function(t,e,n){var r=Ti(t,e),o=r[2],i=this.getAttributeNodeNS(t,o);i?i.value=i.nodeValue=""+n:(i=this.ownerDocument.createAttributeNS(t,e),i.value=i.nodeValue=""+n,this.setAttributeNode(i))},getAttributeNodeNS:function(t,e){return this.attributes.getNamedItemNS(t,e)},getElementsByClassName:function(t){var e=Va(t);return new yt(this,function(n){var r=[];return e.length>0&&io(n,function(o){if(o!==n&&o.nodeType===at){var i=o.getAttribute("class");if(i){var s=t===i;if(!s){var a=Va(i);s=e.every(Pf(a))}s&&r.push(o)}}}),r})},getElementsByTagName:function(t){var e=(this.nodeType===$n?this:this.ownerDocument).type==="html",n=t.toLowerCase();return new yt(this,function(r){var o=[];return io(r,function(i){if(!(i===r||i.nodeType!==at))if(t==="*")o.push(i);else{var s=i.getQualifiedName(),a=e&&i.namespaceURI===wt.HTML?n:t;s===a&&o.push(i)}}),o})},getElementsByTagNameNS:function(t,e){return new yt(this,function(n){var r=[];return io(n,function(o){o!==n&&o.nodeType===at&&(t==="*"||o.namespaceURI===t)&&(e==="*"||o.localName==e)&&r.push(o)}),r})}};$t.prototype.getElementsByClassName=Nt.prototype.getElementsByClassName;$t.prototype.getElementsByTagName=Nt.prototype.getElementsByTagName;$t.prototype.getElementsByTagNameNS=Nt.prototype.getElementsByTagNameNS;Qe(Nt,de);function rn(t){Xe(t),this.namespaceURI=null,this.prefix=null,this.ownerElement=null}rn.prototype.nodeType=Bn;Qe(rn,de);function Ht(t){Xe(t)}Ht.prototype={data:"",substringData:function(t,e){return this.data.substring(t,t+e)},appendData:function(t){t=this.data+t,this.nodeValue=this.data=t,this.length=t.length},insertData:function(t,e){this.replaceData(t,0,e)},deleteData:function(t,e){this.replaceData(t,e,"")},replaceData:function(t,e,n){var r=this.data.substring(0,t),o=this.data.substring(t+e);n=r+n+o,this.nodeValue=this.data=n,this.length=n.length}};Qe(Ht,de);function Dr(t){Xe(t)}Dr.prototype={nodeName:"#text",nodeType:xr,splitText:function(t){var e=this.data,n=e.substring(t);e=e.substring(0,t),this.data=this.nodeValue=e,this.length=e.length;var r=this.ownerDocument.createTextNode(n);return this.parentNode&&this.parentNode.insertBefore(r,this.nextSibling),r}};Qe(Dr,Ht);function co(t){Xe(t)}co.prototype={nodeName:"#comment",nodeType:Ni};Qe(co,Ht);function lo(t){Xe(t)}lo.prototype={nodeName:"#cdata-section",nodeType:Za};Qe(lo,Dr);function uo(t){Xe(t)}uo.prototype.nodeType=tc;Qe(uo,de);function Oi(t){Xe(t)}Oi.prototype.nodeType=Uf;Qe(Oi,de);function Fi(t){Xe(t)}Fi.prototype.nodeType=Rf;Qe(Fi,de);function po(t){Xe(t)}po.prototype.nodeType=ec;Qe(po,de);function Fn(t){Xe(t)}Fn.prototype.nodeName="#document-fragment";Fn.prototype.nodeType=jt;Qe(Fn,de);function fo(t){Xe(t)}fo.prototype.nodeType=$i;Qe(fo,Ht);function dc(){}dc.prototype.serializeToString=function(t,e){return uc.call(t,e)};de.prototype.toString=uc;function uc(t){var e;typeof t=="function"?e={requireWellFormed:!1,splitCDATASections:!0,nodeFilter:t}:t!=null?e={requireWellFormed:!!t.requireWellFormed,splitCDATASections:t.splitCDATASections!==!1,nodeFilter:t.nodeFilter||null}:e={requireWellFormed:!1,splitCDATASections:!0,nodeFilter:null};var n=[],r=this.nodeType===$n&&this.documentElement||this,o=r.prefix,i=r.namespaceURI;if(i&&o==null){var o=r.lookupPrefix(i);if(o==null)var s=[{namespace:i,prefix:null}]}return _i(this,n,s,e),n.join("")}function Ja(t,e,n){var r=t.prefix||"",o=t.namespaceURI;if(!o||r==="xml"&&o===wt.XML||o===wt.XMLNS)return!1;for(var i=n.length;i--;){var s=n[i];if(s.prefix===r)return s.namespace!==o}return!0}function oo(t,e,n,r){if(r&&!Ie.QName_exact.test(e))throw new J('The attribute name "'+e+'" is not a valid XML QName',ze.InvalidStateError);t.push(" ",e,'="',n.replace(/[<>&"\t\n\r]/g,ic),'"')}function _i(t,e,n,r){n||(n=[]);var o=r.nodeFilter,i=r.requireWellFormed,s=r.splitCDATASections,a=t.nodeType===$n?t:t.ownerDocument,c=a.type==="html";qe(t,{ns:n},{enter:function(l,u){var p=u.ns;if(o)if(l=o(l),l){if(typeof l=="string")return e.push(l),null}else return null;switch(l.nodeType){case at:var y=l.attributes,A=y.length,C=l.tagName,B=C;if(!c&&!l.prefix&&l.namespaceURI){for(var P,q=0;q<y.length;q++)if(y.item(q).name==="xmlns"){P=y.item(q).value;break}if(!P)for(var E=p.length-1;E>=0;E--){var S=p[E];if(S.prefix===""&&S.namespace===l.namespaceURI){P=S.namespace;break}}if(P!==l.namespaceURI)for(var E=p.length-1;E>=0;E--){var S=p[E];if(S.namespace===l.namespaceURI){S.prefix&&(B=S.prefix+":"+C);break}}}if(i&&!Ie.QName_exact.test(B))throw new J('The element name "'+B+'" is not a valid XML QName',ze.InvalidStateError);e.push("<",B);for(var N=p.slice(),U=0;U<A;U++){var z=y.item(U);z.prefix=="xmlns"?N.push({prefix:z.localName,namespace:z.value}):z.nodeName=="xmlns"&&N.push({prefix:"",namespace:z.value})}for(var U=0;U<A;U++){var z=y.item(U);if(Ja(z,c,N)){var f=z.prefix||"",w=z.namespaceURI;oo(e,f?"xmlns:"+f:"xmlns",w,i),N.push({prefix:f,namespace:w})}var x=o?o(z):z;x&&(typeof x=="string"?e.push(x):oo(e,x.name,x.value,i))}if(C===B&&Ja(l,c,N)){var I=l.prefix||"",w=l.namespaceURI;oo(e,I?"xmlns:"+I:"xmlns",w,i),N.push({prefix:I,namespace:w})}var L=!l.firstChild;if(L&&(c||l.namespaceURI===wt.HTML)&&(L=Of(C)),L)return e.push("/>"),null;if(e.push(">"),c&&Lf(C)){for(var O=l.firstChild;O;)O.data?e.push(O.data):_i(O,e,N.slice(),r),O=O.nextSibling;return e.push("</",B,">"),null}return{ns:N,tag:B};case $n:case jt:if(i&&l.nodeType===$n&&l.documentElement==null)throw new J("The Document has no documentElement",ze.InvalidStateError);return{ns:p};case Bn:return oo(e,l.name,l.value,i),null;case xr:if(i&&Ie.InvalidChar.test(l.data))throw new J("The Text node data contains characters outside the XML Char production",ze.InvalidStateError);return e.push(l.data.replace(/[<&>]/g,ic)),null;case Za:if(i&&l.data.indexOf("]]>")!==-1)throw new J('The CDATASection data contains "]]>"',ze.InvalidStateError);return s?e.push(Ie.CDATA_START,l.data.replace(/]]>/g,"]]]]><![CDATA[>"),Ie.CDATA_END):e.push(Ie.CDATA_START,l.data,Ie.CDATA_END),null;case Ni:if(i){if(Ie.InvalidChar.test(l.data))throw new J("The comment node data contains characters outside the XML Char production",ze.InvalidStateError);if(l.data.indexOf("--")!==-1||l.data[l.data.length-1]==="-")throw new J('The comment node data contains "--" or ends with "-"',ze.InvalidStateError)}return e.push(Ie.COMMENT_START,l.data,Ie.COMMENT_END),null;case tc:var V=l.publicId,j=l.systemId;if(i){if(!Ie.Name_exact.test(l.name))throw new J('The doctype name "'+l.name+'" is not a valid XML Name',ze.InvalidStateError);if(V&&!Ie.PubidLiteral_match.test(V))throw new J("DocumentType publicId is not a valid PubidLiteral",ze.InvalidStateError);if(j&&j!=="."&&!Ie.SystemLiteral_match.test(j))throw new J("DocumentType systemId is not a valid SystemLiteral",ze.InvalidStateError);if(l.internalSubset&&l.internalSubset.indexOf("]>")!==-1)throw new J('DocumentType internalSubset contains "]>"',ze.InvalidStateError)}return e.push(Ie.DOCTYPE_DECL_START," ",l.name),V?(e.push(" ",Ie.PUBLIC," ",V),j&&j!=="."&&e.push(" ",j)):j&&j!=="."&&e.push(" ",Ie.SYSTEM," ",j),l.internalSubset&&e.push(" [",l.internalSubset,"]"),e.push(">"),null;case $i:if(i){if(!Ie.NCName_exact.test(l.target)||l.target.toLowerCase()==="xml")throw new J('The processing instruction target "'+l.target+'" is not a valid XML NCName or is reserved',ze.InvalidStateError);if(Ie.InvalidChar.test(l.data))throw new J("The ProcessingInstruction data contains characters outside the XML Char production",ze.InvalidStateError);if(l.data.indexOf("?>")!==-1)throw new J('The ProcessingInstruction data contains "?>"',ze.InvalidStateError)}return e.push("<?",l.target," ",l.data,"?>"),null;case ec:if(i&&!Ie.Name_exact.test(l.nodeName))throw new J('The entity reference name "'+l.nodeName+'" is not a valid XML Name',ze.InvalidStateError);return e.push("&",l.nodeName,";"),null;default:return e.push("??",l.nodeName),null}},exit:function(l,u){u&&u.tag&&e.push("</",u.tag,">")}})}function Jf(t,e,n){var r;return qe(e,null,{enter:function(o,i){var s=o.cloneNode(!1);s.ownerDocument=t,s.parentNode=null,i===null?r=s:i.appendChild(s);var a=o.nodeType===Bn||n;return a?s:null}}),r}function pc(t,e,n){var r;return qe(e,null,{enter:function(o,i){var s=new o.constructor(Ke);for(var a in o)if(Nn(o,a)){var c=o[a];typeof c!="object"&&c!=s[a]&&(s[a]=c)}o.childNodes&&(s.childNodes=new Le),s.ownerDocument=t;var l=n;switch(s.nodeType){case at:var u=o.attributes,p=s.attributes=new Ln,y=u.length;p._ownerElement=s;for(var A=0;A<y;A++)s.setAttributeNode(pc(t,u.item(A),!0));break;case Bn:l=!0}return i!==null?i.appendChild(s):r=s,l?s:null}}),r}function fc(t,e,n){t[e]=n}function Ii(t){for(var e=[],n=t.firstChild;n;)n.nodeType===at&&e.push(n),n=n.nextSibling;return e}try{Object.defineProperty&&(Object.defineProperty(yt.prototype,"length",{get:function(){return ao(this),this.$$length}}),Object.defineProperty(de.prototype,"textContent",{get:function(){if(this.nodeType===at||this.nodeType===jt){var t=[];return qe(this,null,{enter:function(e){if(e.nodeType===at||e.nodeType===jt)return!0;if(e.nodeType===$i||e.nodeType===Ni)return null;t.push(e.nodeValue)}}),t.join("")}return this.nodeValue},set:function(t){switch(this.nodeType){case at:case jt:for(;this.firstChild;)this.removeChild(this.firstChild);(t||String(t))&&this.appendChild(this.ownerDocument.createTextNode(t));break;default:this.data=t,this.value=t,this.nodeValue=t}}}),Object.defineProperty(Ht.prototype,"data",{get:function(){return this._data!=null?this._data:""},set:function(t){this._data=t,this.length=typeof t=="string"?t.length:0}}),Object.defineProperty(Ht.prototype,"nodeValue",{get:function(){return this.data},set:function(t){this.data=t},enumerable:!0,configurable:!0}),Object.defineProperty(Nt.prototype,"children",{get:function(){return new yt(this,Ii)}}),Object.defineProperty($t.prototype,"children",{get:function(){return new yt(this,Ii)}}),Object.defineProperty(Fn.prototype,"children",{get:function(){return new yt(this,Ii)}}),fc=function(t,e,n){t["$$"+e]=n})}catch{}Te._updateLiveList=ao;Te.Attr=rn;Te.CDATASection=lo;Te.CharacterData=Ht;Te.Comment=co;Te.Document=$t;Te.DocumentFragment=Fn;Te.DocumentType=uo;Te.DOMImplementation=oc;Te.Element=Nt;Te.Entity=Fi;Te.EntityReference=po;Te.LiveNodeList=yt;Te.NamedNodeMap=Ln;Te.Node=de;Te.NodeList=Le;Te.Notation=Oi;Te.Text=Dr;Te.ProcessingInstruction=fo;Te.walkDOM=qe;Te.XMLSerializer=dc});var hc=se(Cr=>{"use strict";var mc=nn().freeze;Cr.XML_ENTITIES=mc({amp:"&",apos:"'",gt:">",lt:"<",quot:'"'});Cr.HTML_ENTITIES=mc({Aacute:"\xC1",aacute:"\xE1",Abreve:"\u0102",abreve:"\u0103",ac:"\u223E",acd:"\u223F",acE:"\u223E\u0333",Acirc:"\xC2",acirc:"\xE2",acute:"\xB4",Acy:"\u0410",acy:"\u0430",AElig:"\xC6",aelig:"\xE6",af:"\u2061",Afr:"\u{1D504}",afr:"\u{1D51E}",Agrave:"\xC0",agrave:"\xE0",alefsym:"\u2135",aleph:"\u2135",Alpha:"\u0391",alpha:"\u03B1",Amacr:"\u0100",amacr:"\u0101",amalg:"\u2A3F",AMP:"&",amp:"&",And:"\u2A53",and:"\u2227",andand:"\u2A55",andd:"\u2A5C",andslope:"\u2A58",andv:"\u2A5A",ang:"\u2220",ange:"\u29A4",angle:"\u2220",angmsd:"\u2221",angmsdaa:"\u29A8",angmsdab:"\u29A9",angmsdac:"\u29AA",angmsdad:"\u29AB",angmsdae:"\u29AC",angmsdaf:"\u29AD",angmsdag:"\u29AE",angmsdah:"\u29AF",angrt:"\u221F",angrtvb:"\u22BE",angrtvbd:"\u299D",angsph:"\u2222",angst:"\xC5",angzarr:"\u237C",Aogon:"\u0104",aogon:"\u0105",Aopf:"\u{1D538}",aopf:"\u{1D552}",ap:"\u2248",apacir:"\u2A6F",apE:"\u2A70",ape:"\u224A",apid:"\u224B",apos:"'",ApplyFunction:"\u2061",approx:"\u2248",approxeq:"\u224A",Aring:"\xC5",aring:"\xE5",Ascr:"\u{1D49C}",ascr:"\u{1D4B6}",Assign:"\u2254",ast:"*",asymp:"\u2248",asympeq:"\u224D",Atilde:"\xC3",atilde:"\xE3",Auml:"\xC4",auml:"\xE4",awconint:"\u2233",awint:"\u2A11",backcong:"\u224C",backepsilon:"\u03F6",backprime:"\u2035",backsim:"\u223D",backsimeq:"\u22CD",Backslash:"\u2216",Barv:"\u2AE7",barvee:"\u22BD",Barwed:"\u2306",barwed:"\u2305",barwedge:"\u2305",bbrk:"\u23B5",bbrktbrk:"\u23B6",bcong:"\u224C",Bcy:"\u0411",bcy:"\u0431",bdquo:"\u201E",becaus:"\u2235",Because:"\u2235",because:"\u2235",bemptyv:"\u29B0",bepsi:"\u03F6",bernou:"\u212C",Bernoullis:"\u212C",Beta:"\u0392",beta:"\u03B2",beth:"\u2136",between:"\u226C",Bfr:"\u{1D505}",bfr:"\u{1D51F}",bigcap:"\u22C2",bigcirc:"\u25EF",bigcup:"\u22C3",bigodot:"\u2A00",bigoplus:"\u2A01",bigotimes:"\u2A02",bigsqcup:"\u2A06",bigstar:"\u2605",bigtriangledown:"\u25BD",bigtriangleup:"\u25B3",biguplus:"\u2A04",bigvee:"\u22C1",bigwedge:"\u22C0",bkarow:"\u290D",blacklozenge:"\u29EB",blacksquare:"\u25AA",blacktriangle:"\u25B4",blacktriangledown:"\u25BE",blacktriangleleft:"\u25C2",blacktriangleright:"\u25B8",blank:"\u2423",blk12:"\u2592",blk14:"\u2591",blk34:"\u2593",block:"\u2588",bne:"=\u20E5",bnequiv:"\u2261\u20E5",bNot:"\u2AED",bnot:"\u2310",Bopf:"\u{1D539}",bopf:"\u{1D553}",bot:"\u22A5",bottom:"\u22A5",bowtie:"\u22C8",boxbox:"\u29C9",boxDL:"\u2557",boxDl:"\u2556",boxdL:"\u2555",boxdl:"\u2510",boxDR:"\u2554",boxDr:"\u2553",boxdR:"\u2552",boxdr:"\u250C",boxH:"\u2550",boxh:"\u2500",boxHD:"\u2566",boxHd:"\u2564",boxhD:"\u2565",boxhd:"\u252C",boxHU:"\u2569",boxHu:"\u2567",boxhU:"\u2568",boxhu:"\u2534",boxminus:"\u229F",boxplus:"\u229E",boxtimes:"\u22A0",boxUL:"\u255D",boxUl:"\u255C",boxuL:"\u255B",boxul:"\u2518",boxUR:"\u255A",boxUr:"\u2559",boxuR:"\u2558",boxur:"\u2514",boxV:"\u2551",boxv:"\u2502",boxVH:"\u256C",boxVh:"\u256B",boxvH:"\u256A",boxvh:"\u253C",boxVL:"\u2563",boxVl:"\u2562",boxvL:"\u2561",boxvl:"\u2524",boxVR:"\u2560",boxVr:"\u255F",boxvR:"\u255E",boxvr:"\u251C",bprime:"\u2035",Breve:"\u02D8",breve:"\u02D8",brvbar:"\xA6",Bscr:"\u212C",bscr:"\u{1D4B7}",bsemi:"\u204F",bsim:"\u223D",bsime:"\u22CD",bsol:"\\",bsolb:"\u29C5",bsolhsub:"\u27C8",bull:"\u2022",bullet:"\u2022",bump:"\u224E",bumpE:"\u2AAE",bumpe:"\u224F",Bumpeq:"\u224E",bumpeq:"\u224F",Cacute:"\u0106",cacute:"\u0107",Cap:"\u22D2",cap:"\u2229",capand:"\u2A44",capbrcup:"\u2A49",capcap:"\u2A4B",capcup:"\u2A47",capdot:"\u2A40",CapitalDifferentialD:"\u2145",caps:"\u2229\uFE00",caret:"\u2041",caron:"\u02C7",Cayleys:"\u212D",ccaps:"\u2A4D",Ccaron:"\u010C",ccaron:"\u010D",Ccedil:"\xC7",ccedil:"\xE7",Ccirc:"\u0108",ccirc:"\u0109",Cconint:"\u2230",ccups:"\u2A4C",ccupssm:"\u2A50",Cdot:"\u010A",cdot:"\u010B",cedil:"\xB8",Cedilla:"\xB8",cemptyv:"\u29B2",cent:"\xA2",CenterDot:"\xB7",centerdot:"\xB7",Cfr:"\u212D",cfr:"\u{1D520}",CHcy:"\u0427",chcy:"\u0447",check:"\u2713",checkmark:"\u2713",Chi:"\u03A7",chi:"\u03C7",cir:"\u25CB",circ:"\u02C6",circeq:"\u2257",circlearrowleft:"\u21BA",circlearrowright:"\u21BB",circledast:"\u229B",circledcirc:"\u229A",circleddash:"\u229D",CircleDot:"\u2299",circledR:"\xAE",circledS:"\u24C8",CircleMinus:"\u2296",CirclePlus:"\u2295",CircleTimes:"\u2297",cirE:"\u29C3",cire:"\u2257",cirfnint:"\u2A10",cirmid:"\u2AEF",cirscir:"\u29C2",ClockwiseContourIntegral:"\u2232",CloseCurlyDoubleQuote:"\u201D",CloseCurlyQuote:"\u2019",clubs:"\u2663",clubsuit:"\u2663",Colon:"\u2237",colon:":",Colone:"\u2A74",colone:"\u2254",coloneq:"\u2254",comma:",",commat:"@",comp:"\u2201",compfn:"\u2218",complement:"\u2201",complexes:"\u2102",cong:"\u2245",congdot:"\u2A6D",Congruent:"\u2261",Conint:"\u222F",conint:"\u222E",ContourIntegral:"\u222E",Copf:"\u2102",copf:"\u{1D554}",coprod:"\u2210",Coproduct:"\u2210",COPY:"\xA9",copy:"\xA9",copysr:"\u2117",CounterClockwiseContourIntegral:"\u2233",crarr:"\u21B5",Cross:"\u2A2F",cross:"\u2717",Cscr:"\u{1D49E}",cscr:"\u{1D4B8}",csub:"\u2ACF",csube:"\u2AD1",csup:"\u2AD0",csupe:"\u2AD2",ctdot:"\u22EF",cudarrl:"\u2938",cudarrr:"\u2935",cuepr:"\u22DE",cuesc:"\u22DF",cularr:"\u21B6",cularrp:"\u293D",Cup:"\u22D3",cup:"\u222A",cupbrcap:"\u2A48",CupCap:"\u224D",cupcap:"\u2A46",cupcup:"\u2A4A",cupdot:"\u228D",cupor:"\u2A45",cups:"\u222A\uFE00",curarr:"\u21B7",curarrm:"\u293C",curlyeqprec:"\u22DE",curlyeqsucc:"\u22DF",curlyvee:"\u22CE",curlywedge:"\u22CF",curren:"\xA4",curvearrowleft:"\u21B6",curvearrowright:"\u21B7",cuvee:"\u22CE",cuwed:"\u22CF",cwconint:"\u2232",cwint:"\u2231",cylcty:"\u232D",Dagger:"\u2021",dagger:"\u2020",daleth:"\u2138",Darr:"\u21A1",dArr:"\u21D3",darr:"\u2193",dash:"\u2010",Dashv:"\u2AE4",dashv:"\u22A3",dbkarow:"\u290F",dblac:"\u02DD",Dcaron:"\u010E",dcaron:"\u010F",Dcy:"\u0414",dcy:"\u0434",DD:"\u2145",dd:"\u2146",ddagger:"\u2021",ddarr:"\u21CA",DDotrahd:"\u2911",ddotseq:"\u2A77",deg:"\xB0",Del:"\u2207",Delta:"\u0394",delta:"\u03B4",demptyv:"\u29B1",dfisht:"\u297F",Dfr:"\u{1D507}",dfr:"\u{1D521}",dHar:"\u2965",dharl:"\u21C3",dharr:"\u21C2",DiacriticalAcute:"\xB4",DiacriticalDot:"\u02D9",DiacriticalDoubleAcute:"\u02DD",DiacriticalGrave:"`",DiacriticalTilde:"\u02DC",diam:"\u22C4",Diamond:"\u22C4",diamond:"\u22C4",diamondsuit:"\u2666",diams:"\u2666",die:"\xA8",DifferentialD:"\u2146",digamma:"\u03DD",disin:"\u22F2",div:"\xF7",divide:"\xF7",divideontimes:"\u22C7",divonx:"\u22C7",DJcy:"\u0402",djcy:"\u0452",dlcorn:"\u231E",dlcrop:"\u230D",dollar:"$",Dopf:"\u{1D53B}",dopf:"\u{1D555}",Dot:"\xA8",dot:"\u02D9",DotDot:"\u20DC",doteq:"\u2250",doteqdot:"\u2251",DotEqual:"\u2250",dotminus:"\u2238",dotplus:"\u2214",dotsquare:"\u22A1",doublebarwedge:"\u2306",DoubleContourIntegral:"\u222F",DoubleDot:"\xA8",DoubleDownArrow:"\u21D3",DoubleLeftArrow:"\u21D0",DoubleLeftRightArrow:"\u21D4",DoubleLeftTee:"\u2AE4",DoubleLongLeftArrow:"\u27F8",DoubleLongLeftRightArrow:"\u27FA",DoubleLongRightArrow:"\u27F9",DoubleRightArrow:"\u21D2",DoubleRightTee:"\u22A8",DoubleUpArrow:"\u21D1",DoubleUpDownArrow:"\u21D5",DoubleVerticalBar:"\u2225",DownArrow:"\u2193",Downarrow:"\u21D3",downarrow:"\u2193",DownArrowBar:"\u2913",DownArrowUpArrow:"\u21F5",DownBreve:"\u0311",downdownarrows:"\u21CA",downharpoonleft:"\u21C3",downharpoonright:"\u21C2",DownLeftRightVector:"\u2950",DownLeftTeeVector:"\u295E",DownLeftVector:"\u21BD",DownLeftVectorBar:"\u2956",DownRightTeeVector:"\u295F",DownRightVector:"\u21C1",DownRightVectorBar:"\u2957",DownTee:"\u22A4",DownTeeArrow:"\u21A7",drbkarow:"\u2910",drcorn:"\u231F",drcrop:"\u230C",Dscr:"\u{1D49F}",dscr:"\u{1D4B9}",DScy:"\u0405",dscy:"\u0455",dsol:"\u29F6",Dstrok:"\u0110",dstrok:"\u0111",dtdot:"\u22F1",dtri:"\u25BF",dtrif:"\u25BE",duarr:"\u21F5",duhar:"\u296F",dwangle:"\u29A6",DZcy:"\u040F",dzcy:"\u045F",dzigrarr:"\u27FF",Eacute:"\xC9",eacute:"\xE9",easter:"\u2A6E",Ecaron:"\u011A",ecaron:"\u011B",ecir:"\u2256",Ecirc:"\xCA",ecirc:"\xEA",ecolon:"\u2255",Ecy:"\u042D",ecy:"\u044D",eDDot:"\u2A77",Edot:"\u0116",eDot:"\u2251",edot:"\u0117",ee:"\u2147",efDot:"\u2252",Efr:"\u{1D508}",efr:"\u{1D522}",eg:"\u2A9A",Egrave:"\xC8",egrave:"\xE8",egs:"\u2A96",egsdot:"\u2A98",el:"\u2A99",Element:"\u2208",elinters:"\u23E7",ell:"\u2113",els:"\u2A95",elsdot:"\u2A97",Emacr:"\u0112",emacr:"\u0113",empty:"\u2205",emptyset:"\u2205",EmptySmallSquare:"\u25FB",emptyv:"\u2205",EmptyVerySmallSquare:"\u25AB",emsp:"\u2003",emsp13:"\u2004",emsp14:"\u2005",ENG:"\u014A",eng:"\u014B",ensp:"\u2002",Eogon:"\u0118",eogon:"\u0119",Eopf:"\u{1D53C}",eopf:"\u{1D556}",epar:"\u22D5",eparsl:"\u29E3",eplus:"\u2A71",epsi:"\u03B5",Epsilon:"\u0395",epsilon:"\u03B5",epsiv:"\u03F5",eqcirc:"\u2256",eqcolon:"\u2255",eqsim:"\u2242",eqslantgtr:"\u2A96",eqslantless:"\u2A95",Equal:"\u2A75",equals:"=",EqualTilde:"\u2242",equest:"\u225F",Equilibrium:"\u21CC",equiv:"\u2261",equivDD:"\u2A78",eqvparsl:"\u29E5",erarr:"\u2971",erDot:"\u2253",Escr:"\u2130",escr:"\u212F",esdot:"\u2250",Esim:"\u2A73",esim:"\u2242",Eta:"\u0397",eta:"\u03B7",ETH:"\xD0",eth:"\xF0",Euml:"\xCB",euml:"\xEB",euro:"\u20AC",excl:"!",exist:"\u2203",Exists:"\u2203",expectation:"\u2130",ExponentialE:"\u2147",exponentiale:"\u2147",fallingdotseq:"\u2252",Fcy:"\u0424",fcy:"\u0444",female:"\u2640",ffilig:"\uFB03",fflig:"\uFB00",ffllig:"\uFB04",Ffr:"\u{1D509}",ffr:"\u{1D523}",filig:"\uFB01",FilledSmallSquare:"\u25FC",FilledVerySmallSquare:"\u25AA",fjlig:"fj",flat:"\u266D",fllig:"\uFB02",fltns:"\u25B1",fnof:"\u0192",Fopf:"\u{1D53D}",fopf:"\u{1D557}",ForAll:"\u2200",forall:"\u2200",fork:"\u22D4",forkv:"\u2AD9",Fouriertrf:"\u2131",fpartint:"\u2A0D",frac12:"\xBD",frac13:"\u2153",frac14:"\xBC",frac15:"\u2155",frac16:"\u2159",frac18:"\u215B",frac23:"\u2154",frac25:"\u2156",frac34:"\xBE",frac35:"\u2157",frac38:"\u215C",frac45:"\u2158",frac56:"\u215A",frac58:"\u215D",frac78:"\u215E",frasl:"\u2044",frown:"\u2322",Fscr:"\u2131",fscr:"\u{1D4BB}",gacute:"\u01F5",Gamma:"\u0393",gamma:"\u03B3",Gammad:"\u03DC",gammad:"\u03DD",gap:"\u2A86",Gbreve:"\u011E",gbreve:"\u011F",Gcedil:"\u0122",Gcirc:"\u011C",gcirc:"\u011D",Gcy:"\u0413",gcy:"\u0433",Gdot:"\u0120",gdot:"\u0121",gE:"\u2267",ge:"\u2265",gEl:"\u2A8C",gel:"\u22DB",geq:"\u2265",geqq:"\u2267",geqslant:"\u2A7E",ges:"\u2A7E",gescc:"\u2AA9",gesdot:"\u2A80",gesdoto:"\u2A82",gesdotol:"\u2A84",gesl:"\u22DB\uFE00",gesles:"\u2A94",Gfr:"\u{1D50A}",gfr:"\u{1D524}",Gg:"\u22D9",gg:"\u226B",ggg:"\u22D9",gimel:"\u2137",GJcy:"\u0403",gjcy:"\u0453",gl:"\u2277",gla:"\u2AA5",glE:"\u2A92",glj:"\u2AA4",gnap:"\u2A8A",gnapprox:"\u2A8A",gnE:"\u2269",gne:"\u2A88",gneq:"\u2A88",gneqq:"\u2269",gnsim:"\u22E7",Gopf:"\u{1D53E}",gopf:"\u{1D558}",grave:"`",GreaterEqual:"\u2265",GreaterEqualLess:"\u22DB",GreaterFullEqual:"\u2267",GreaterGreater:"\u2AA2",GreaterLess:"\u2277",GreaterSlantEqual:"\u2A7E",GreaterTilde:"\u2273",Gscr:"\u{1D4A2}",gscr:"\u210A",gsim:"\u2273",gsime:"\u2A8E",gsiml:"\u2A90",Gt:"\u226B",GT:">",gt:">",gtcc:"\u2AA7",gtcir:"\u2A7A",gtdot:"\u22D7",gtlPar:"\u2995",gtquest:"\u2A7C",gtrapprox:"\u2A86",gtrarr:"\u2978",gtrdot:"\u22D7",gtreqless:"\u22DB",gtreqqless:"\u2A8C",gtrless:"\u2277",gtrsim:"\u2273",gvertneqq:"\u2269\uFE00",gvnE:"\u2269\uFE00",Hacek:"\u02C7",hairsp:"\u200A",half:"\xBD",hamilt:"\u210B",HARDcy:"\u042A",hardcy:"\u044A",hArr:"\u21D4",harr:"\u2194",harrcir:"\u2948",harrw:"\u21AD",Hat:"^",hbar:"\u210F",Hcirc:"\u0124",hcirc:"\u0125",hearts:"\u2665",heartsuit:"\u2665",hellip:"\u2026",hercon:"\u22B9",Hfr:"\u210C",hfr:"\u{1D525}",HilbertSpace:"\u210B",hksearow:"\u2925",hkswarow:"\u2926",hoarr:"\u21FF",homtht:"\u223B",hookleftarrow:"\u21A9",hookrightarrow:"\u21AA",Hopf:"\u210D",hopf:"\u{1D559}",horbar:"\u2015",HorizontalLine:"\u2500",Hscr:"\u210B",hscr:"\u{1D4BD}",hslash:"\u210F",Hstrok:"\u0126",hstrok:"\u0127",HumpDownHump:"\u224E",HumpEqual:"\u224F",hybull:"\u2043",hyphen:"\u2010",Iacute:"\xCD",iacute:"\xED",ic:"\u2063",Icirc:"\xCE",icirc:"\xEE",Icy:"\u0418",icy:"\u0438",Idot:"\u0130",IEcy:"\u0415",iecy:"\u0435",iexcl:"\xA1",iff:"\u21D4",Ifr:"\u2111",ifr:"\u{1D526}",Igrave:"\xCC",igrave:"\xEC",ii:"\u2148",iiiint:"\u2A0C",iiint:"\u222D",iinfin:"\u29DC",iiota:"\u2129",IJlig:"\u0132",ijlig:"\u0133",Im:"\u2111",Imacr:"\u012A",imacr:"\u012B",image:"\u2111",ImaginaryI:"\u2148",imagline:"\u2110",imagpart:"\u2111",imath:"\u0131",imof:"\u22B7",imped:"\u01B5",Implies:"\u21D2",in:"\u2208",incare:"\u2105",infin:"\u221E",infintie:"\u29DD",inodot:"\u0131",Int:"\u222C",int:"\u222B",intcal:"\u22BA",integers:"\u2124",Integral:"\u222B",intercal:"\u22BA",Intersection:"\u22C2",intlarhk:"\u2A17",intprod:"\u2A3C",InvisibleComma:"\u2063",InvisibleTimes:"\u2062",IOcy:"\u0401",iocy:"\u0451",Iogon:"\u012E",iogon:"\u012F",Iopf:"\u{1D540}",iopf:"\u{1D55A}",Iota:"\u0399",iota:"\u03B9",iprod:"\u2A3C",iquest:"\xBF",Iscr:"\u2110",iscr:"\u{1D4BE}",isin:"\u2208",isindot:"\u22F5",isinE:"\u22F9",isins:"\u22F4",isinsv:"\u22F3",isinv:"\u2208",it:"\u2062",Itilde:"\u0128",itilde:"\u0129",Iukcy:"\u0406",iukcy:"\u0456",Iuml:"\xCF",iuml:"\xEF",Jcirc:"\u0134",jcirc:"\u0135",Jcy:"\u0419",jcy:"\u0439",Jfr:"\u{1D50D}",jfr:"\u{1D527}",jmath:"\u0237",Jopf:"\u{1D541}",jopf:"\u{1D55B}",Jscr:"\u{1D4A5}",jscr:"\u{1D4BF}",Jsercy:"\u0408",jsercy:"\u0458",Jukcy:"\u0404",jukcy:"\u0454",Kappa:"\u039A",kappa:"\u03BA",kappav:"\u03F0",Kcedil:"\u0136",kcedil:"\u0137",Kcy:"\u041A",kcy:"\u043A",Kfr:"\u{1D50E}",kfr:"\u{1D528}",kgreen:"\u0138",KHcy:"\u0425",khcy:"\u0445",KJcy:"\u040C",kjcy:"\u045C",Kopf:"\u{1D542}",kopf:"\u{1D55C}",Kscr:"\u{1D4A6}",kscr:"\u{1D4C0}",lAarr:"\u21DA",Lacute:"\u0139",lacute:"\u013A",laemptyv:"\u29B4",lagran:"\u2112",Lambda:"\u039B",lambda:"\u03BB",Lang:"\u27EA",lang:"\u27E8",langd:"\u2991",langle:"\u27E8",lap:"\u2A85",Laplacetrf:"\u2112",laquo:"\xAB",Larr:"\u219E",lArr:"\u21D0",larr:"\u2190",larrb:"\u21E4",larrbfs:"\u291F",larrfs:"\u291D",larrhk:"\u21A9",larrlp:"\u21AB",larrpl:"\u2939",larrsim:"\u2973",larrtl:"\u21A2",lat:"\u2AAB",lAtail:"\u291B",latail:"\u2919",late:"\u2AAD",lates:"\u2AAD\uFE00",lBarr:"\u290E",lbarr:"\u290C",lbbrk:"\u2772",lbrace:"{",lbrack:"[",lbrke:"\u298B",lbrksld:"\u298F",lbrkslu:"\u298D",Lcaron:"\u013D",lcaron:"\u013E",Lcedil:"\u013B",lcedil:"\u013C",lceil:"\u2308",lcub:"{",Lcy:"\u041B",lcy:"\u043B",ldca:"\u2936",ldquo:"\u201C",ldquor:"\u201E",ldrdhar:"\u2967",ldrushar:"\u294B",ldsh:"\u21B2",lE:"\u2266",le:"\u2264",LeftAngleBracket:"\u27E8",LeftArrow:"\u2190",Leftarrow:"\u21D0",leftarrow:"\u2190",LeftArrowBar:"\u21E4",LeftArrowRightArrow:"\u21C6",leftarrowtail:"\u21A2",LeftCeiling:"\u2308",LeftDoubleBracket:"\u27E6",LeftDownTeeVector:"\u2961",LeftDownVector:"\u21C3",LeftDownVectorBar:"\u2959",LeftFloor:"\u230A",leftharpoondown:"\u21BD",leftharpoonup:"\u21BC",leftleftarrows:"\u21C7",LeftRightArrow:"\u2194",Leftrightarrow:"\u21D4",leftrightarrow:"\u2194",leftrightarrows:"\u21C6",leftrightharpoons:"\u21CB",leftrightsquigarrow:"\u21AD",LeftRightVector:"\u294E",LeftTee:"\u22A3",LeftTeeArrow:"\u21A4",LeftTeeVector:"\u295A",leftthreetimes:"\u22CB",LeftTriangle:"\u22B2",LeftTriangleBar:"\u29CF",LeftTriangleEqual:"\u22B4",LeftUpDownVector:"\u2951",LeftUpTeeVector:"\u2960",LeftUpVector:"\u21BF",LeftUpVectorBar:"\u2958",LeftVector:"\u21BC",LeftVectorBar:"\u2952",lEg:"\u2A8B",leg:"\u22DA",leq:"\u2264",leqq:"\u2266",leqslant:"\u2A7D",les:"\u2A7D",lescc:"\u2AA8",lesdot:"\u2A7F",lesdoto:"\u2A81",lesdotor:"\u2A83",lesg:"\u22DA\uFE00",lesges:"\u2A93",lessapprox:"\u2A85",lessdot:"\u22D6",lesseqgtr:"\u22DA",lesseqqgtr:"\u2A8B",LessEqualGreater:"\u22DA",LessFullEqual:"\u2266",LessGreater:"\u2276",lessgtr:"\u2276",LessLess:"\u2AA1",lesssim:"\u2272",LessSlantEqual:"\u2A7D",LessTilde:"\u2272",lfisht:"\u297C",lfloor:"\u230A",Lfr:"\u{1D50F}",lfr:"\u{1D529}",lg:"\u2276",lgE:"\u2A91",lHar:"\u2962",lhard:"\u21BD",lharu:"\u21BC",lharul:"\u296A",lhblk:"\u2584",LJcy:"\u0409",ljcy:"\u0459",Ll:"\u22D8",ll:"\u226A",llarr:"\u21C7",llcorner:"\u231E",Lleftarrow:"\u21DA",llhard:"\u296B",lltri:"\u25FA",Lmidot:"\u013F",lmidot:"\u0140",lmoust:"\u23B0",lmoustache:"\u23B0",lnap:"\u2A89",lnapprox:"\u2A89",lnE:"\u2268",lne:"\u2A87",lneq:"\u2A87",lneqq:"\u2268",lnsim:"\u22E6",loang:"\u27EC",loarr:"\u21FD",lobrk:"\u27E6",LongLeftArrow:"\u27F5",Longleftarrow:"\u27F8",longleftarrow:"\u27F5",LongLeftRightArrow:"\u27F7",Longleftrightarrow:"\u27FA",longleftrightarrow:"\u27F7",longmapsto:"\u27FC",LongRightArrow:"\u27F6",Longrightarrow:"\u27F9",longrightarrow:"\u27F6",looparrowleft:"\u21AB",looparrowright:"\u21AC",lopar:"\u2985",Lopf:"\u{1D543}",lopf:"\u{1D55D}",loplus:"\u2A2D",lotimes:"\u2A34",lowast:"\u2217",lowbar:"_",LowerLeftArrow:"\u2199",LowerRightArrow:"\u2198",loz:"\u25CA",lozenge:"\u25CA",lozf:"\u29EB",lpar:"(",lparlt:"\u2993",lrarr:"\u21C6",lrcorner:"\u231F",lrhar:"\u21CB",lrhard:"\u296D",lrm:"\u200E",lrtri:"\u22BF",lsaquo:"\u2039",Lscr:"\u2112",lscr:"\u{1D4C1}",Lsh:"\u21B0",lsh:"\u21B0",lsim:"\u2272",lsime:"\u2A8D",lsimg:"\u2A8F",lsqb:"[",lsquo:"\u2018",lsquor:"\u201A",Lstrok:"\u0141",lstrok:"\u0142",Lt:"\u226A",LT:"<",lt:"<",ltcc:"\u2AA6",ltcir:"\u2A79",ltdot:"\u22D6",lthree:"\u22CB",ltimes:"\u22C9",ltlarr:"\u2976",ltquest:"\u2A7B",ltri:"\u25C3",ltrie:"\u22B4",ltrif:"\u25C2",ltrPar:"\u2996",lurdshar:"\u294A",luruhar:"\u2966",lvertneqq:"\u2268\uFE00",lvnE:"\u2268\uFE00",macr:"\xAF",male:"\u2642",malt:"\u2720",maltese:"\u2720",Map:"\u2905",map:"\u21A6",mapsto:"\u21A6",mapstodown:"\u21A7",mapstoleft:"\u21A4",mapstoup:"\u21A5",marker:"\u25AE",mcomma:"\u2A29",Mcy:"\u041C",mcy:"\u043C",mdash:"\u2014",mDDot:"\u223A",measuredangle:"\u2221",MediumSpace:"\u205F",Mellintrf:"\u2133",Mfr:"\u{1D510}",mfr:"\u{1D52A}",mho:"\u2127",micro:"\xB5",mid:"\u2223",midast:"*",midcir:"\u2AF0",middot:"\xB7",minus:"\u2212",minusb:"\u229F",minusd:"\u2238",minusdu:"\u2A2A",MinusPlus:"\u2213",mlcp:"\u2ADB",mldr:"\u2026",mnplus:"\u2213",models:"\u22A7",Mopf:"\u{1D544}",mopf:"\u{1D55E}",mp:"\u2213",Mscr:"\u2133",mscr:"\u{1D4C2}",mstpos:"\u223E",Mu:"\u039C",mu:"\u03BC",multimap:"\u22B8",mumap:"\u22B8",nabla:"\u2207",Nacute:"\u0143",nacute:"\u0144",nang:"\u2220\u20D2",nap:"\u2249",napE:"\u2A70\u0338",napid:"\u224B\u0338",napos:"\u0149",napprox:"\u2249",natur:"\u266E",natural:"\u266E",naturals:"\u2115",nbsp:"\xA0",nbump:"\u224E\u0338",nbumpe:"\u224F\u0338",ncap:"\u2A43",Ncaron:"\u0147",ncaron:"\u0148",Ncedil:"\u0145",ncedil:"\u0146",ncong:"\u2247",ncongdot:"\u2A6D\u0338",ncup:"\u2A42",Ncy:"\u041D",ncy:"\u043D",ndash:"\u2013",ne:"\u2260",nearhk:"\u2924",neArr:"\u21D7",nearr:"\u2197",nearrow:"\u2197",nedot:"\u2250\u0338",NegativeMediumSpace:"\u200B",NegativeThickSpace:"\u200B",NegativeThinSpace:"\u200B",NegativeVeryThinSpace:"\u200B",nequiv:"\u2262",nesear:"\u2928",nesim:"\u2242\u0338",NestedGreaterGreater:"\u226B",NestedLessLess:"\u226A",NewLine:`
`,nexist:"\u2204",nexists:"\u2204",Nfr:"\u{1D511}",nfr:"\u{1D52B}",ngE:"\u2267\u0338",nge:"\u2271",ngeq:"\u2271",ngeqq:"\u2267\u0338",ngeqslant:"\u2A7E\u0338",nges:"\u2A7E\u0338",nGg:"\u22D9\u0338",ngsim:"\u2275",nGt:"\u226B\u20D2",ngt:"\u226F",ngtr:"\u226F",nGtv:"\u226B\u0338",nhArr:"\u21CE",nharr:"\u21AE",nhpar:"\u2AF2",ni:"\u220B",nis:"\u22FC",nisd:"\u22FA",niv:"\u220B",NJcy:"\u040A",njcy:"\u045A",nlArr:"\u21CD",nlarr:"\u219A",nldr:"\u2025",nlE:"\u2266\u0338",nle:"\u2270",nLeftarrow:"\u21CD",nleftarrow:"\u219A",nLeftrightarrow:"\u21CE",nleftrightarrow:"\u21AE",nleq:"\u2270",nleqq:"\u2266\u0338",nleqslant:"\u2A7D\u0338",nles:"\u2A7D\u0338",nless:"\u226E",nLl:"\u22D8\u0338",nlsim:"\u2274",nLt:"\u226A\u20D2",nlt:"\u226E",nltri:"\u22EA",nltrie:"\u22EC",nLtv:"\u226A\u0338",nmid:"\u2224",NoBreak:"\u2060",NonBreakingSpace:"\xA0",Nopf:"\u2115",nopf:"\u{1D55F}",Not:"\u2AEC",not:"\xAC",NotCongruent:"\u2262",NotCupCap:"\u226D",NotDoubleVerticalBar:"\u2226",NotElement:"\u2209",NotEqual:"\u2260",NotEqualTilde:"\u2242\u0338",NotExists:"\u2204",NotGreater:"\u226F",NotGreaterEqual:"\u2271",NotGreaterFullEqual:"\u2267\u0338",NotGreaterGreater:"\u226B\u0338",NotGreaterLess:"\u2279",NotGreaterSlantEqual:"\u2A7E\u0338",NotGreaterTilde:"\u2275",NotHumpDownHump:"\u224E\u0338",NotHumpEqual:"\u224F\u0338",notin:"\u2209",notindot:"\u22F5\u0338",notinE:"\u22F9\u0338",notinva:"\u2209",notinvb:"\u22F7",notinvc:"\u22F6",NotLeftTriangle:"\u22EA",NotLeftTriangleBar:"\u29CF\u0338",NotLeftTriangleEqual:"\u22EC",NotLess:"\u226E",NotLessEqual:"\u2270",NotLessGreater:"\u2278",NotLessLess:"\u226A\u0338",NotLessSlantEqual:"\u2A7D\u0338",NotLessTilde:"\u2274",NotNestedGreaterGreater:"\u2AA2\u0338",NotNestedLessLess:"\u2AA1\u0338",notni:"\u220C",notniva:"\u220C",notnivb:"\u22FE",notnivc:"\u22FD",NotPrecedes:"\u2280",NotPrecedesEqual:"\u2AAF\u0338",NotPrecedesSlantEqual:"\u22E0",NotReverseElement:"\u220C",NotRightTriangle:"\u22EB",NotRightTriangleBar:"\u29D0\u0338",NotRightTriangleEqual:"\u22ED",NotSquareSubset:"\u228F\u0338",NotSquareSubsetEqual:"\u22E2",NotSquareSuperset:"\u2290\u0338",NotSquareSupersetEqual:"\u22E3",NotSubset:"\u2282\u20D2",NotSubsetEqual:"\u2288",NotSucceeds:"\u2281",NotSucceedsEqual:"\u2AB0\u0338",NotSucceedsSlantEqual:"\u22E1",NotSucceedsTilde:"\u227F\u0338",NotSuperset:"\u2283\u20D2",NotSupersetEqual:"\u2289",NotTilde:"\u2241",NotTildeEqual:"\u2244",NotTildeFullEqual:"\u2247",NotTildeTilde:"\u2249",NotVerticalBar:"\u2224",npar:"\u2226",nparallel:"\u2226",nparsl:"\u2AFD\u20E5",npart:"\u2202\u0338",npolint:"\u2A14",npr:"\u2280",nprcue:"\u22E0",npre:"\u2AAF\u0338",nprec:"\u2280",npreceq:"\u2AAF\u0338",nrArr:"\u21CF",nrarr:"\u219B",nrarrc:"\u2933\u0338",nrarrw:"\u219D\u0338",nRightarrow:"\u21CF",nrightarrow:"\u219B",nrtri:"\u22EB",nrtrie:"\u22ED",nsc:"\u2281",nsccue:"\u22E1",nsce:"\u2AB0\u0338",Nscr:"\u{1D4A9}",nscr:"\u{1D4C3}",nshortmid:"\u2224",nshortparallel:"\u2226",nsim:"\u2241",nsime:"\u2244",nsimeq:"\u2244",nsmid:"\u2224",nspar:"\u2226",nsqsube:"\u22E2",nsqsupe:"\u22E3",nsub:"\u2284",nsubE:"\u2AC5\u0338",nsube:"\u2288",nsubset:"\u2282\u20D2",nsubseteq:"\u2288",nsubseteqq:"\u2AC5\u0338",nsucc:"\u2281",nsucceq:"\u2AB0\u0338",nsup:"\u2285",nsupE:"\u2AC6\u0338",nsupe:"\u2289",nsupset:"\u2283\u20D2",nsupseteq:"\u2289",nsupseteqq:"\u2AC6\u0338",ntgl:"\u2279",Ntilde:"\xD1",ntilde:"\xF1",ntlg:"\u2278",ntriangleleft:"\u22EA",ntrianglelefteq:"\u22EC",ntriangleright:"\u22EB",ntrianglerighteq:"\u22ED",Nu:"\u039D",nu:"\u03BD",num:"#",numero:"\u2116",numsp:"\u2007",nvap:"\u224D\u20D2",nVDash:"\u22AF",nVdash:"\u22AE",nvDash:"\u22AD",nvdash:"\u22AC",nvge:"\u2265\u20D2",nvgt:">\u20D2",nvHarr:"\u2904",nvinfin:"\u29DE",nvlArr:"\u2902",nvle:"\u2264\u20D2",nvlt:"<\u20D2",nvltrie:"\u22B4\u20D2",nvrArr:"\u2903",nvrtrie:"\u22B5\u20D2",nvsim:"\u223C\u20D2",nwarhk:"\u2923",nwArr:"\u21D6",nwarr:"\u2196",nwarrow:"\u2196",nwnear:"\u2927",Oacute:"\xD3",oacute:"\xF3",oast:"\u229B",ocir:"\u229A",Ocirc:"\xD4",ocirc:"\xF4",Ocy:"\u041E",ocy:"\u043E",odash:"\u229D",Odblac:"\u0150",odblac:"\u0151",odiv:"\u2A38",odot:"\u2299",odsold:"\u29BC",OElig:"\u0152",oelig:"\u0153",ofcir:"\u29BF",Ofr:"\u{1D512}",ofr:"\u{1D52C}",ogon:"\u02DB",Ograve:"\xD2",ograve:"\xF2",ogt:"\u29C1",ohbar:"\u29B5",ohm:"\u03A9",oint:"\u222E",olarr:"\u21BA",olcir:"\u29BE",olcross:"\u29BB",oline:"\u203E",olt:"\u29C0",Omacr:"\u014C",omacr:"\u014D",Omega:"\u03A9",omega:"\u03C9",Omicron:"\u039F",omicron:"\u03BF",omid:"\u29B6",ominus:"\u2296",Oopf:"\u{1D546}",oopf:"\u{1D560}",opar:"\u29B7",OpenCurlyDoubleQuote:"\u201C",OpenCurlyQuote:"\u2018",operp:"\u29B9",oplus:"\u2295",Or:"\u2A54",or:"\u2228",orarr:"\u21BB",ord:"\u2A5D",order:"\u2134",orderof:"\u2134",ordf:"\xAA",ordm:"\xBA",origof:"\u22B6",oror:"\u2A56",orslope:"\u2A57",orv:"\u2A5B",oS:"\u24C8",Oscr:"\u{1D4AA}",oscr:"\u2134",Oslash:"\xD8",oslash:"\xF8",osol:"\u2298",Otilde:"\xD5",otilde:"\xF5",Otimes:"\u2A37",otimes:"\u2297",otimesas:"\u2A36",Ouml:"\xD6",ouml:"\xF6",ovbar:"\u233D",OverBar:"\u203E",OverBrace:"\u23DE",OverBracket:"\u23B4",OverParenthesis:"\u23DC",par:"\u2225",para:"\xB6",parallel:"\u2225",parsim:"\u2AF3",parsl:"\u2AFD",part:"\u2202",PartialD:"\u2202",Pcy:"\u041F",pcy:"\u043F",percnt:"%",period:".",permil:"\u2030",perp:"\u22A5",pertenk:"\u2031",Pfr:"\u{1D513}",pfr:"\u{1D52D}",Phi:"\u03A6",phi:"\u03C6",phiv:"\u03D5",phmmat:"\u2133",phone:"\u260E",Pi:"\u03A0",pi:"\u03C0",pitchfork:"\u22D4",piv:"\u03D6",planck:"\u210F",planckh:"\u210E",plankv:"\u210F",plus:"+",plusacir:"\u2A23",plusb:"\u229E",pluscir:"\u2A22",plusdo:"\u2214",plusdu:"\u2A25",pluse:"\u2A72",PlusMinus:"\xB1",plusmn:"\xB1",plussim:"\u2A26",plustwo:"\u2A27",pm:"\xB1",Poincareplane:"\u210C",pointint:"\u2A15",Popf:"\u2119",popf:"\u{1D561}",pound:"\xA3",Pr:"\u2ABB",pr:"\u227A",prap:"\u2AB7",prcue:"\u227C",prE:"\u2AB3",pre:"\u2AAF",prec:"\u227A",precapprox:"\u2AB7",preccurlyeq:"\u227C",Precedes:"\u227A",PrecedesEqual:"\u2AAF",PrecedesSlantEqual:"\u227C",PrecedesTilde:"\u227E",preceq:"\u2AAF",precnapprox:"\u2AB9",precneqq:"\u2AB5",precnsim:"\u22E8",precsim:"\u227E",Prime:"\u2033",prime:"\u2032",primes:"\u2119",prnap:"\u2AB9",prnE:"\u2AB5",prnsim:"\u22E8",prod:"\u220F",Product:"\u220F",profalar:"\u232E",profline:"\u2312",profsurf:"\u2313",prop:"\u221D",Proportion:"\u2237",Proportional:"\u221D",propto:"\u221D",prsim:"\u227E",prurel:"\u22B0",Pscr:"\u{1D4AB}",pscr:"\u{1D4C5}",Psi:"\u03A8",psi:"\u03C8",puncsp:"\u2008",Qfr:"\u{1D514}",qfr:"\u{1D52E}",qint:"\u2A0C",Qopf:"\u211A",qopf:"\u{1D562}",qprime:"\u2057",Qscr:"\u{1D4AC}",qscr:"\u{1D4C6}",quaternions:"\u210D",quatint:"\u2A16",quest:"?",questeq:"\u225F",QUOT:'"',quot:'"',rAarr:"\u21DB",race:"\u223D\u0331",Racute:"\u0154",racute:"\u0155",radic:"\u221A",raemptyv:"\u29B3",Rang:"\u27EB",rang:"\u27E9",rangd:"\u2992",range:"\u29A5",rangle:"\u27E9",raquo:"\xBB",Rarr:"\u21A0",rArr:"\u21D2",rarr:"\u2192",rarrap:"\u2975",rarrb:"\u21E5",rarrbfs:"\u2920",rarrc:"\u2933",rarrfs:"\u291E",rarrhk:"\u21AA",rarrlp:"\u21AC",rarrpl:"\u2945",rarrsim:"\u2974",Rarrtl:"\u2916",rarrtl:"\u21A3",rarrw:"\u219D",rAtail:"\u291C",ratail:"\u291A",ratio:"\u2236",rationals:"\u211A",RBarr:"\u2910",rBarr:"\u290F",rbarr:"\u290D",rbbrk:"\u2773",rbrace:"}",rbrack:"]",rbrke:"\u298C",rbrksld:"\u298E",rbrkslu:"\u2990",Rcaron:"\u0158",rcaron:"\u0159",Rcedil:"\u0156",rcedil:"\u0157",rceil:"\u2309",rcub:"}",Rcy:"\u0420",rcy:"\u0440",rdca:"\u2937",rdldhar:"\u2969",rdquo:"\u201D",rdquor:"\u201D",rdsh:"\u21B3",Re:"\u211C",real:"\u211C",realine:"\u211B",realpart:"\u211C",reals:"\u211D",rect:"\u25AD",REG:"\xAE",reg:"\xAE",ReverseElement:"\u220B",ReverseEquilibrium:"\u21CB",ReverseUpEquilibrium:"\u296F",rfisht:"\u297D",rfloor:"\u230B",Rfr:"\u211C",rfr:"\u{1D52F}",rHar:"\u2964",rhard:"\u21C1",rharu:"\u21C0",rharul:"\u296C",Rho:"\u03A1",rho:"\u03C1",rhov:"\u03F1",RightAngleBracket:"\u27E9",RightArrow:"\u2192",Rightarrow:"\u21D2",rightarrow:"\u2192",RightArrowBar:"\u21E5",RightArrowLeftArrow:"\u21C4",rightarrowtail:"\u21A3",RightCeiling:"\u2309",RightDoubleBracket:"\u27E7",RightDownTeeVector:"\u295D",RightDownVector:"\u21C2",RightDownVectorBar:"\u2955",RightFloor:"\u230B",rightharpoondown:"\u21C1",rightharpoonup:"\u21C0",rightleftarrows:"\u21C4",rightleftharpoons:"\u21CC",rightrightarrows:"\u21C9",rightsquigarrow:"\u219D",RightTee:"\u22A2",RightTeeArrow:"\u21A6",RightTeeVector:"\u295B",rightthreetimes:"\u22CC",RightTriangle:"\u22B3",RightTriangleBar:"\u29D0",RightTriangleEqual:"\u22B5",RightUpDownVector:"\u294F",RightUpTeeVector:"\u295C",RightUpVector:"\u21BE",RightUpVectorBar:"\u2954",RightVector:"\u21C0",RightVectorBar:"\u2953",ring:"\u02DA",risingdotseq:"\u2253",rlarr:"\u21C4",rlhar:"\u21CC",rlm:"\u200F",rmoust:"\u23B1",rmoustache:"\u23B1",rnmid:"\u2AEE",roang:"\u27ED",roarr:"\u21FE",robrk:"\u27E7",ropar:"\u2986",Ropf:"\u211D",ropf:"\u{1D563}",roplus:"\u2A2E",rotimes:"\u2A35",RoundImplies:"\u2970",rpar:")",rpargt:"\u2994",rppolint:"\u2A12",rrarr:"\u21C9",Rrightarrow:"\u21DB",rsaquo:"\u203A",Rscr:"\u211B",rscr:"\u{1D4C7}",Rsh:"\u21B1",rsh:"\u21B1",rsqb:"]",rsquo:"\u2019",rsquor:"\u2019",rthree:"\u22CC",rtimes:"\u22CA",rtri:"\u25B9",rtrie:"\u22B5",rtrif:"\u25B8",rtriltri:"\u29CE",RuleDelayed:"\u29F4",ruluhar:"\u2968",rx:"\u211E",Sacute:"\u015A",sacute:"\u015B",sbquo:"\u201A",Sc:"\u2ABC",sc:"\u227B",scap:"\u2AB8",Scaron:"\u0160",scaron:"\u0161",sccue:"\u227D",scE:"\u2AB4",sce:"\u2AB0",Scedil:"\u015E",scedil:"\u015F",Scirc:"\u015C",scirc:"\u015D",scnap:"\u2ABA",scnE:"\u2AB6",scnsim:"\u22E9",scpolint:"\u2A13",scsim:"\u227F",Scy:"\u0421",scy:"\u0441",sdot:"\u22C5",sdotb:"\u22A1",sdote:"\u2A66",searhk:"\u2925",seArr:"\u21D8",searr:"\u2198",searrow:"\u2198",sect:"\xA7",semi:";",seswar:"\u2929",setminus:"\u2216",setmn:"\u2216",sext:"\u2736",Sfr:"\u{1D516}",sfr:"\u{1D530}",sfrown:"\u2322",sharp:"\u266F",SHCHcy:"\u0429",shchcy:"\u0449",SHcy:"\u0428",shcy:"\u0448",ShortDownArrow:"\u2193",ShortLeftArrow:"\u2190",shortmid:"\u2223",shortparallel:"\u2225",ShortRightArrow:"\u2192",ShortUpArrow:"\u2191",shy:"\xAD",Sigma:"\u03A3",sigma:"\u03C3",sigmaf:"\u03C2",sigmav:"\u03C2",sim:"\u223C",simdot:"\u2A6A",sime:"\u2243",simeq:"\u2243",simg:"\u2A9E",simgE:"\u2AA0",siml:"\u2A9D",simlE:"\u2A9F",simne:"\u2246",simplus:"\u2A24",simrarr:"\u2972",slarr:"\u2190",SmallCircle:"\u2218",smallsetminus:"\u2216",smashp:"\u2A33",smeparsl:"\u29E4",smid:"\u2223",smile:"\u2323",smt:"\u2AAA",smte:"\u2AAC",smtes:"\u2AAC\uFE00",SOFTcy:"\u042C",softcy:"\u044C",sol:"/",solb:"\u29C4",solbar:"\u233F",Sopf:"\u{1D54A}",sopf:"\u{1D564}",spades:"\u2660",spadesuit:"\u2660",spar:"\u2225",sqcap:"\u2293",sqcaps:"\u2293\uFE00",sqcup:"\u2294",sqcups:"\u2294\uFE00",Sqrt:"\u221A",sqsub:"\u228F",sqsube:"\u2291",sqsubset:"\u228F",sqsubseteq:"\u2291",sqsup:"\u2290",sqsupe:"\u2292",sqsupset:"\u2290",sqsupseteq:"\u2292",squ:"\u25A1",Square:"\u25A1",square:"\u25A1",SquareIntersection:"\u2293",SquareSubset:"\u228F",SquareSubsetEqual:"\u2291",SquareSuperset:"\u2290",SquareSupersetEqual:"\u2292",SquareUnion:"\u2294",squarf:"\u25AA",squf:"\u25AA",srarr:"\u2192",Sscr:"\u{1D4AE}",sscr:"\u{1D4C8}",ssetmn:"\u2216",ssmile:"\u2323",sstarf:"\u22C6",Star:"\u22C6",star:"\u2606",starf:"\u2605",straightepsilon:"\u03F5",straightphi:"\u03D5",strns:"\xAF",Sub:"\u22D0",sub:"\u2282",subdot:"\u2ABD",subE:"\u2AC5",sube:"\u2286",subedot:"\u2AC3",submult:"\u2AC1",subnE:"\u2ACB",subne:"\u228A",subplus:"\u2ABF",subrarr:"\u2979",Subset:"\u22D0",subset:"\u2282",subseteq:"\u2286",subseteqq:"\u2AC5",SubsetEqual:"\u2286",subsetneq:"\u228A",subsetneqq:"\u2ACB",subsim:"\u2AC7",subsub:"\u2AD5",subsup:"\u2AD3",succ:"\u227B",succapprox:"\u2AB8",succcurlyeq:"\u227D",Succeeds:"\u227B",SucceedsEqual:"\u2AB0",SucceedsSlantEqual:"\u227D",SucceedsTilde:"\u227F",succeq:"\u2AB0",succnapprox:"\u2ABA",succneqq:"\u2AB6",succnsim:"\u22E9",succsim:"\u227F",SuchThat:"\u220B",Sum:"\u2211",sum:"\u2211",sung:"\u266A",Sup:"\u22D1",sup:"\u2283",sup1:"\xB9",sup2:"\xB2",sup3:"\xB3",supdot:"\u2ABE",supdsub:"\u2AD8",supE:"\u2AC6",supe:"\u2287",supedot:"\u2AC4",Superset:"\u2283",SupersetEqual:"\u2287",suphsol:"\u27C9",suphsub:"\u2AD7",suplarr:"\u297B",supmult:"\u2AC2",supnE:"\u2ACC",supne:"\u228B",supplus:"\u2AC0",Supset:"\u22D1",supset:"\u2283",supseteq:"\u2287",supseteqq:"\u2AC6",supsetneq:"\u228B",supsetneqq:"\u2ACC",supsim:"\u2AC8",supsub:"\u2AD4",supsup:"\u2AD6",swarhk:"\u2926",swArr:"\u21D9",swarr:"\u2199",swarrow:"\u2199",swnwar:"\u292A",szlig:"\xDF",Tab:"	",target:"\u2316",Tau:"\u03A4",tau:"\u03C4",tbrk:"\u23B4",Tcaron:"\u0164",tcaron:"\u0165",Tcedil:"\u0162",tcedil:"\u0163",Tcy:"\u0422",tcy:"\u0442",tdot:"\u20DB",telrec:"\u2315",Tfr:"\u{1D517}",tfr:"\u{1D531}",there4:"\u2234",Therefore:"\u2234",therefore:"\u2234",Theta:"\u0398",theta:"\u03B8",thetasym:"\u03D1",thetav:"\u03D1",thickapprox:"\u2248",thicksim:"\u223C",ThickSpace:"\u205F\u200A",thinsp:"\u2009",ThinSpace:"\u2009",thkap:"\u2248",thksim:"\u223C",THORN:"\xDE",thorn:"\xFE",Tilde:"\u223C",tilde:"\u02DC",TildeEqual:"\u2243",TildeFullEqual:"\u2245",TildeTilde:"\u2248",times:"\xD7",timesb:"\u22A0",timesbar:"\u2A31",timesd:"\u2A30",tint:"\u222D",toea:"\u2928",top:"\u22A4",topbot:"\u2336",topcir:"\u2AF1",Topf:"\u{1D54B}",topf:"\u{1D565}",topfork:"\u2ADA",tosa:"\u2929",tprime:"\u2034",TRADE:"\u2122",trade:"\u2122",triangle:"\u25B5",triangledown:"\u25BF",triangleleft:"\u25C3",trianglelefteq:"\u22B4",triangleq:"\u225C",triangleright:"\u25B9",trianglerighteq:"\u22B5",tridot:"\u25EC",trie:"\u225C",triminus:"\u2A3A",TripleDot:"\u20DB",triplus:"\u2A39",trisb:"\u29CD",tritime:"\u2A3B",trpezium:"\u23E2",Tscr:"\u{1D4AF}",tscr:"\u{1D4C9}",TScy:"\u0426",tscy:"\u0446",TSHcy:"\u040B",tshcy:"\u045B",Tstrok:"\u0166",tstrok:"\u0167",twixt:"\u226C",twoheadleftarrow:"\u219E",twoheadrightarrow:"\u21A0",Uacute:"\xDA",uacute:"\xFA",Uarr:"\u219F",uArr:"\u21D1",uarr:"\u2191",Uarrocir:"\u2949",Ubrcy:"\u040E",ubrcy:"\u045E",Ubreve:"\u016C",ubreve:"\u016D",Ucirc:"\xDB",ucirc:"\xFB",Ucy:"\u0423",ucy:"\u0443",udarr:"\u21C5",Udblac:"\u0170",udblac:"\u0171",udhar:"\u296E",ufisht:"\u297E",Ufr:"\u{1D518}",ufr:"\u{1D532}",Ugrave:"\xD9",ugrave:"\xF9",uHar:"\u2963",uharl:"\u21BF",uharr:"\u21BE",uhblk:"\u2580",ulcorn:"\u231C",ulcorner:"\u231C",ulcrop:"\u230F",ultri:"\u25F8",Umacr:"\u016A",umacr:"\u016B",uml:"\xA8",UnderBar:"_",UnderBrace:"\u23DF",UnderBracket:"\u23B5",UnderParenthesis:"\u23DD",Union:"\u22C3",UnionPlus:"\u228E",Uogon:"\u0172",uogon:"\u0173",Uopf:"\u{1D54C}",uopf:"\u{1D566}",UpArrow:"\u2191",Uparrow:"\u21D1",uparrow:"\u2191",UpArrowBar:"\u2912",UpArrowDownArrow:"\u21C5",UpDownArrow:"\u2195",Updownarrow:"\u21D5",updownarrow:"\u2195",UpEquilibrium:"\u296E",upharpoonleft:"\u21BF",upharpoonright:"\u21BE",uplus:"\u228E",UpperLeftArrow:"\u2196",UpperRightArrow:"\u2197",Upsi:"\u03D2",upsi:"\u03C5",upsih:"\u03D2",Upsilon:"\u03A5",upsilon:"\u03C5",UpTee:"\u22A5",UpTeeArrow:"\u21A5",upuparrows:"\u21C8",urcorn:"\u231D",urcorner:"\u231D",urcrop:"\u230E",Uring:"\u016E",uring:"\u016F",urtri:"\u25F9",Uscr:"\u{1D4B0}",uscr:"\u{1D4CA}",utdot:"\u22F0",Utilde:"\u0168",utilde:"\u0169",utri:"\u25B5",utrif:"\u25B4",uuarr:"\u21C8",Uuml:"\xDC",uuml:"\xFC",uwangle:"\u29A7",vangrt:"\u299C",varepsilon:"\u03F5",varkappa:"\u03F0",varnothing:"\u2205",varphi:"\u03D5",varpi:"\u03D6",varpropto:"\u221D",vArr:"\u21D5",varr:"\u2195",varrho:"\u03F1",varsigma:"\u03C2",varsubsetneq:"\u228A\uFE00",varsubsetneqq:"\u2ACB\uFE00",varsupsetneq:"\u228B\uFE00",varsupsetneqq:"\u2ACC\uFE00",vartheta:"\u03D1",vartriangleleft:"\u22B2",vartriangleright:"\u22B3",Vbar:"\u2AEB",vBar:"\u2AE8",vBarv:"\u2AE9",Vcy:"\u0412",vcy:"\u0432",VDash:"\u22AB",Vdash:"\u22A9",vDash:"\u22A8",vdash:"\u22A2",Vdashl:"\u2AE6",Vee:"\u22C1",vee:"\u2228",veebar:"\u22BB",veeeq:"\u225A",vellip:"\u22EE",Verbar:"\u2016",verbar:"|",Vert:"\u2016",vert:"|",VerticalBar:"\u2223",VerticalLine:"|",VerticalSeparator:"\u2758",VerticalTilde:"\u2240",VeryThinSpace:"\u200A",Vfr:"\u{1D519}",vfr:"\u{1D533}",vltri:"\u22B2",vnsub:"\u2282\u20D2",vnsup:"\u2283\u20D2",Vopf:"\u{1D54D}",vopf:"\u{1D567}",vprop:"\u221D",vrtri:"\u22B3",Vscr:"\u{1D4B1}",vscr:"\u{1D4CB}",vsubnE:"\u2ACB\uFE00",vsubne:"\u228A\uFE00",vsupnE:"\u2ACC\uFE00",vsupne:"\u228B\uFE00",Vvdash:"\u22AA",vzigzag:"\u299A",Wcirc:"\u0174",wcirc:"\u0175",wedbar:"\u2A5F",Wedge:"\u22C0",wedge:"\u2227",wedgeq:"\u2259",weierp:"\u2118",Wfr:"\u{1D51A}",wfr:"\u{1D534}",Wopf:"\u{1D54E}",wopf:"\u{1D568}",wp:"\u2118",wr:"\u2240",wreath:"\u2240",Wscr:"\u{1D4B2}",wscr:"\u{1D4CC}",xcap:"\u22C2",xcirc:"\u25EF",xcup:"\u22C3",xdtri:"\u25BD",Xfr:"\u{1D51B}",xfr:"\u{1D535}",xhArr:"\u27FA",xharr:"\u27F7",Xi:"\u039E",xi:"\u03BE",xlArr:"\u27F8",xlarr:"\u27F5",xmap:"\u27FC",xnis:"\u22FB",xodot:"\u2A00",Xopf:"\u{1D54F}",xopf:"\u{1D569}",xoplus:"\u2A01",xotime:"\u2A02",xrArr:"\u27F9",xrarr:"\u27F6",Xscr:"\u{1D4B3}",xscr:"\u{1D4CD}",xsqcup:"\u2A06",xuplus:"\u2A04",xutri:"\u25B3",xvee:"\u22C1",xwedge:"\u22C0",Yacute:"\xDD",yacute:"\xFD",YAcy:"\u042F",yacy:"\u044F",Ycirc:"\u0176",ycirc:"\u0177",Ycy:"\u042B",ycy:"\u044B",yen:"\xA5",Yfr:"\u{1D51C}",yfr:"\u{1D536}",YIcy:"\u0407",yicy:"\u0457",Yopf:"\u{1D550}",yopf:"\u{1D56A}",Yscr:"\u{1D4B4}",yscr:"\u{1D4CE}",YUcy:"\u042E",yucy:"\u044E",Yuml:"\u0178",yuml:"\xFF",Zacute:"\u0179",zacute:"\u017A",Zcaron:"\u017D",zcaron:"\u017E",Zcy:"\u0417",zcy:"\u0437",Zdot:"\u017B",zdot:"\u017C",zeetrf:"\u2128",ZeroWidthSpace:"\u200B",Zeta:"\u0396",zeta:"\u03B6",Zfr:"\u2128",zfr:"\u{1D537}",ZHcy:"\u0416",zhcy:"\u0436",zigrarr:"\u21DD",Zopf:"\u2124",zopf:"\u{1D56B}",Zscr:"\u{1D4B5}",zscr:"\u{1D4CF}",zwj:"\u200D",zwnj:"\u200C"});Cr.entityMap=Cr.HTML_ENTITIES});var Cc=se(ho=>{"use strict";var Un=nn(),oe=ki(),wc=hr(),Xf=Un.isHTMLEscapableRawTextElement,Qf=Un.isHTMLMimeType,Zf=Un.isHTMLRawTextElement,kr=Un.hasOwn,gc=Un.NAMESPACE,em=wc.ParseError,tm=wc.DOMException,_n=0,Vt=1,Mn=2,Sr=3,Pn=4,Rn=5,Ar=6,mo=7;function vc(){}vc.prototype={parse:function(t,e,n){var r=this.domBuilder;r.startDocument(),im(e,e=Object.create(null)),nm(t,e,n,r,this.errorHandler),r.endDocument()}};var Pi=/&#?\w+;?/g;function nm(t,e,n,r,o){var i=Qf(r.mimeType);t.indexOf(oe.UNICODE_REPLACEMENT_CHARACTER)>=0&&o.warning("Unicode replacement character detected, source encoding issues?");function s(v){if(v>65535){v-=65536;var d=55296+(v>>10),m=56320+(v&1023);return String.fromCharCode(d,m)}else return String.fromCharCode(v)}function a(v){var d=v[v.length-1]===";"?v:v+";";if(!i&&d!==v)return o.error("EntityRef: expecting ;"),v;var m=oe.Reference.exec(d);if(!m||m[0].length!==d.length)return o.error("entity not matching Reference production: "+v),v;var h=d.slice(1,-1);return kr(n,h)?n[h]:h.charAt(0)==="#"?s(parseInt(h.substring(1).replace("x","0x"))):(o.error("entity not found:"+v),v)}function c(v){if(v>P){var d=t.substring(P,v).replace(Pi,a);y&&A(P),r.characters(d,0,v-P),P=v}}var l=0,u=0,p=/\r\n?|\n|$/g,y=r.locator;function A(v,d){for(;v>=u&&(d=p.exec(t));)l=u,u=d.index+d[0].length,y.lineNumber++;y.columnNumber=v-l+1}for(var C=[{currentNSMap:e}],B=[],P=0;;){try{var q=t.indexOf("<",P);if(q<0){if(!i&&B.length>0)return o.fatalError("unclosed xml tag(s): "+B.join(", "));if(!t.substring(P).match(/^\s*$/)){var E=r.doc,S=E.createTextNode(t.substring(P));if(E.documentElement)return o.error("Extra content at the end of the document");E.appendChild(S),r.currentElement=S}return}if(q>P){var N=t.substring(P,q);!i&&B.length===0&&(N=N.replace(new RegExp(oe.S_OPT.source,"g"),""),N&&o.error("Unexpected content outside root element: '"+N+"'")),c(q)}switch(t.charAt(q+1)){case"/":var H=t.indexOf(">",q+2),U=t.substring(q+2,H>0?H:void 0);if(!U)return o.fatalError("end tag name missing");var z=oe.reg("^",oe.QName_group,oe.S_OPT,"$"),f=H>0&&z.exec(U);if(!f){var w=H>0&&oe.reg("^",oe.QName_group).exec(U);if(i&&w)o.warning('end tag name contains invalid trailing characters: "'+U+'"'),f=w;else if(w&&new RegExp(z.source,z.flags+"m").test(U))o.error('end tag name is followed by a line break and trailing content: "'+U+'"'),f=w;else return o.fatalError('end tag name contains invalid characters: "'+U+'"')}if(!r.currentElement&&!r.doc.documentElement)return;var x=B[B.length-1]||r.currentElement.tagName||r.doc.documentElement.tagName||"";if(x!==f[1]){var I=f[1].toLowerCase();if(!i||x.toLowerCase()!==I)return o.fatalError('Opening and ending tag mismatch: "'+x+'" != "'+U+'"')}var L=C.pop();B.pop();var O=L.localNSMap;if(r.endElement(L.uri,L.localName,x),O)for(var V in O)kr(O,V)&&r.endPrefixMapping(V);H++;break;case"?":y&&A(q),H=am(t,q,r,o);break;case"!":y&&A(q),H=xc(t,q,r,o,i);break;default:y&&A(q);var j=new Dc,W=C[C.length-1].currentNSMap,H=rm(t,q,j,W,a,o,i),X=j.length;if(j.closed||(i&&Un.isHTMLVoidElement(j.tagName)?j.closed=!0:B.push(j.tagName)),y&&X){for(var Y=yc(y,{}),D=0;D<X;D++){var $=j[D];A($.offset),$.locator=yc(y,{})}r.locator=Y,bc(j,r,W)&&C.push(j),r.locator=y}else bc(j,r,W)&&C.push(j);i&&!j.closed?H=om(t,H,j.tagName,a,r):H++}}catch(v){if(v instanceof em)throw v;if(v instanceof tm)return o.fatalError("Error constructing the DOM: "+v.name+": "+v.message,v);o.error("element parse error: "+v),H=-1}H>P?P=H:c(Math.max(q,P)+1)}}function yc(t,e){return e.lineNumber=t.lineNumber,e.columnNumber=t.columnNumber,e}function rm(t,e,n,r,o,i,s){function a(A,C,B){if(kr(n.attributeNames,A))return i.fatalError("Attribute "+A+" redefined");if(!s&&C.indexOf("<")>=0)return i.fatalError("Unescaped '<' not allowed in attributes values");n.addValue(A,C.replace(/[\t\n\r]/g," ").replace(Pi,o),B)}for(var c,l,u=++e,p=_n;;){var y=t.charAt(u);if(p===_n&&y==="<")throw new Error("unexpected < in tag name: "+t.slice(e,u));switch(y){case"=":if(p===Vt)c=t.slice(e,u),p=Sr;else if(p===Mn)p=Sr;else throw new Error("attribute equal must after attrName");break;case"'":case'"':if(p===Sr||p===Vt)if(p===Vt&&(i.warning('attribute value must after "="'),c=t.slice(e,u)),e=u+1,u=t.indexOf(y,e),u>0)l=t.slice(e,u),a(c,l,e-1),p=Rn;else throw new Error("attribute value no end '"+y+"' match");else if(p==Pn)l=t.slice(e,u),a(c,l,e),i.warning('attribute "'+c+'" missed start quot('+y+")!!"),e=u+1,p=Rn;else throw new Error('attribute value must after "="');break;case"/":switch(p){case _n:n.setTagName(t.slice(e,u));case Rn:case Ar:case mo:p=mo,n.closed=!0;case Pn:case Vt:break;case Mn:n.closed=!0;break;default:throw new Error("attribute invalid close char('/')")}break;case"":return i.error("unexpected end of input"),p==_n&&n.setTagName(t.slice(e,u)),u;case">":switch(p){case _n:n.setTagName(t.slice(e,u));case Rn:case Ar:case mo:break;case Pn:case Vt:l=t.slice(e,u),l.slice(-1)==="/"&&(n.closed=!0,l=l.slice(0,-1));case Mn:p===Mn&&(l=c),p==Pn?(i.warning('attribute "'+l+'" missed quot(")!'),a(c,l,e)):(s||i.warning('attribute "'+l+'" missed value!! "'+l+'" instead!!'),a(l,l,e));break;case Sr:if(!s)return i.fatalError(`AttValue: ' or " expected`)}return u;case"\x80":y=" ";default:if(y<=" ")switch(p){case _n:n.setTagName(t.slice(e,u)),p=Ar;break;case Vt:c=t.slice(e,u),p=Mn;break;case Pn:var l=t.slice(e,u);i.warning('attribute "'+l+'" missed quot(")!!'),a(c,l,e);case Rn:p=Ar;break}else switch(p){case Mn:s||i.warning('attribute "'+c+'" missed value!! "'+c+'" instead2!!'),a(c,c,e),e=u,p=Vt;break;case Rn:i.warning('attribute space is required"'+c+'"!!');case Ar:p=Vt,e=u;break;case Sr:p=Pn,e=u;break;case mo:throw new Error("elements closed character '/' and '>' must be connected to")}}u++}}function bc(t,e,n){for(var r=t.tagName,o=null,p=t.length;p--;){var i=t[p],s=i.qName,a=i.value,y=s.indexOf(":");if(y>0)var c=i.prefix=s.slice(0,y),l=s.slice(y+1),u=c==="xmlns"&&l;else l=s,c=null,u=s==="xmlns"&&"";i.localName=l,u!==!1&&(o==null&&(o=Object.create(null),n=Object.create(n)),n[u]=o[u]=a,i.uri=gc.XMLNS,e.startPrefixMapping(u,a))}for(var p=t.length;p--;)i=t[p],i.prefix&&(i.prefix==="xml"&&(i.uri=gc.XML),i.prefix!=="xmlns"&&(i.uri=n[i.prefix]));var y=r.indexOf(":");y>0?(c=t.prefix=r.slice(0,y),l=t.localName=r.slice(y+1)):(c=null,l=t.localName=r);var A=t.uri=n[c||""];if(e.startElement(A,l,r,t),t.closed){if(e.endElement(A,l,r),o)for(c in o)kr(o,c)&&e.endPrefixMapping(c)}else return t.currentNSMap=n,t.localNSMap=o,!0}function om(t,e,n,r,o){var i=Xf(n);if(i||Zf(n)){var s=new RegExp("</"+n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+">","ig");s.lastIndex=e;var a=s.exec(t),c=a?a.index:-1;if(c<0)return e+1;var l=t.substring(e+1,c);return i&&(l=l.replace(Pi,r)),o.characters(l,0,l.length),c}return e+1}function im(t,e){for(var n in t)kr(t,n)&&(e[n]=t[n])}function Ec(t,e){var n=e;function r(u){return u=u||0,t.charAt(n+u)}function o(u){u=u||1,n+=u}function i(){for(var u=0;n<t.length;){var p=r();if(p!==" "&&p!==`
`&&p!=="	"&&p!=="\r")return u;u++,o()}return-1}function s(){return t.substring(n)}function a(u){return t.substring(n,n+u.length)===u}function c(u){return t.substring(n,n+u.length).toUpperCase()===u.toUpperCase()}function l(u){var p=oe.reg("^",u),y=p.exec(s());return y?(o(y[0].length),y[0]):null}return{char:r,getIndex:function(){return n},getMatch:l,getSource:function(){return t},skip:o,skipBlanks:i,substringFromIndex:s,substringStartsWith:a,substringStartsWithCaseInsensitive:c}}function sm(t,e){function n(a,c){var l=oe.PI.exec(a.substringFromIndex());return l?l[1].toLowerCase()==="xml"?c.fatalError("xml declaration is only allowed at the start of the document, but found at position "+a.getIndex()):(a.skip(l[0].length),l[0]):c.fatalError("processing instruction is not well-formed at position "+a.getIndex())}var r=t.getSource();if(t.char()==="["){t.skip(1);for(var o=t.getIndex();t.getIndex()<r.length;){if(t.skipBlanks(),t.char()==="]"){var i=r.substring(o,t.getIndex());return t.skip(1),i}var s=null;if(t.char()==="<"&&t.char(1)==="!")switch(t.char(2)){case"E":t.char(3)==="L"?s=t.getMatch(oe.elementdecl):t.char(3)==="N"&&(s=t.getMatch(oe.EntityDecl));break;case"A":s=t.getMatch(oe.AttlistDecl);break;case"N":s=t.getMatch(oe.NotationDecl);break;case"-":s=t.getMatch(oe.Comment);break}else if(t.char()==="<"&&t.char(1)==="?")s=n(t,e);else if(t.char()==="%")s=t.getMatch(oe.PEReference);else return e.fatalError("Error detected in Markup declaration");if(!s)return e.fatalError("Error in internal subset at position "+t.getIndex())}return e.fatalError("doctype internal subset is not well-formed, missing ]")}}function xc(t,e,n,r,o){var i=Ec(t,e);switch(o?i.char(2).toUpperCase():i.char(2)){case"-":var s=i.getMatch(oe.Comment);return s?(n.comment(s,oe.COMMENT_START.length,s.length-oe.COMMENT_START.length-oe.COMMENT_END.length),i.getIndex()):r.fatalError("comment is not well-formed at position "+i.getIndex());case"[":var a=i.getMatch(oe.CDSect);return a?!o&&!n.currentElement?r.fatalError("CDATA outside of element"):(n.startCDATA(),n.characters(a,oe.CDATA_START.length,a.length-oe.CDATA_START.length-oe.CDATA_END.length),n.endCDATA(),i.getIndex()):r.fatalError("Invalid CDATA starting at position "+e);case"D":{if(n.doc&&n.doc.documentElement)return r.fatalError("Doctype not allowed inside or after documentElement at position "+i.getIndex());if(o?!i.substringStartsWithCaseInsensitive(oe.DOCTYPE_DECL_START):!i.substringStartsWith(oe.DOCTYPE_DECL_START))return r.fatalError("Expected "+oe.DOCTYPE_DECL_START+" at position "+i.getIndex());if(i.skip(oe.DOCTYPE_DECL_START.length),i.skipBlanks()<1)return r.fatalError("Expected whitespace after "+oe.DOCTYPE_DECL_START+" at position "+i.getIndex());var c={name:void 0,publicId:void 0,systemId:void 0,internalSubset:void 0};if(c.name=i.getMatch(oe.Name),!c.name)return r.fatalError("doctype name missing or contains unexpected characters at position "+i.getIndex());if(o&&c.name.toLowerCase()!=="html"&&r.warning("Unexpected DOCTYPE in HTML document at position "+i.getIndex()),i.skipBlanks(),i.substringStartsWith(oe.PUBLIC)||i.substringStartsWith(oe.SYSTEM)){var l=oe.ExternalID_match.exec(i.substringFromIndex());if(!l)return r.fatalError("doctype external id is not well-formed at position "+i.getIndex());l.groups.SystemLiteralOnly!==void 0?c.systemId=l.groups.SystemLiteralOnly:(c.systemId=l.groups.SystemLiteral,c.publicId=l.groups.PubidLiteral),i.skip(l[0].length)}else if(o&&i.substringStartsWithCaseInsensitive(oe.SYSTEM)){if(i.skip(oe.SYSTEM.length),i.skipBlanks()<1)return r.fatalError("Expected whitespace after "+oe.SYSTEM+" at position "+i.getIndex());if(c.systemId=i.getMatch(oe.ABOUT_LEGACY_COMPAT_SystemLiteral),!c.systemId)return r.fatalError("Expected "+oe.ABOUT_LEGACY_COMPAT+" in single or double quotes after "+oe.SYSTEM+" at position "+i.getIndex())}return o&&c.systemId&&!oe.ABOUT_LEGACY_COMPAT_SystemLiteral.test(c.systemId)&&r.warning("Unexpected doctype.systemId in HTML document at position "+i.getIndex()),o||(i.skipBlanks(),c.internalSubset=sm(i,r)),i.skipBlanks(),i.char()!==">"?r.fatalError("doctype not terminated with > at position "+i.getIndex()):(i.skip(1),n.startDTD(c.name,c.publicId,c.systemId,c.internalSubset),n.endDTD(),i.getIndex())}default:return r.fatalError('Not well-formed XML starting with "<!" at position '+e)}}function am(t,e,n,r){var o=t.substring(e).match(oe.PI);if(!o)return r.fatalError("Invalid processing instruction starting at position "+e);if(o[1].toLowerCase()==="xml"){if(e>0)return r.fatalError("processing instruction at position "+e+" is an xml declaration which is only at the start of the document");if(!oe.XMLDecl.test(t.substring(e)))return r.fatalError("xml declaration is not well-formed")}return n.processingInstruction(o[1],o[2]),e+o[0].length}function Dc(){this.attributeNames=Object.create(null)}Dc.prototype={setTagName:function(t){if(!oe.QName_exact.test(t))throw new Error("invalid tagName:"+t);this.tagName=t},addValue:function(t,e,n){if(!oe.QName_exact.test(t))throw new Error("invalid attribute:"+t);this.attributeNames[t]=this.length,this[this.length++]={qName:t,value:e,offset:n}},length:0,getLocalName:function(t){return this[t].localName},getLocator:function(t){return this[t].locator},getQName:function(t){return this[t].qName},getURI:function(t){return this[t].uri},getValue:function(t){return this[t].value}};ho.XMLReader=vc;ho.parseUtils=Ec;ho.parseDoctypeCommentOrCData=xc});var Nc=se(jn=>{"use strict";var on=nn(),cm=Mi(),lm=hr(),Sc=hc(),dm=Cc(),um=cm.DOMImplementation,pm=on.hasDefaultHTMLNamespace,fm=on.isHTMLMimeType,mm=on.isValidMimeType,Ic=on.MIME_TYPE,Ri=on.NAMESPACE,Ac=lm.ParseError,hm=dm.XMLReader;function Tc(t){return t.replace(/\r[\n\u0085]/g,`
`).replace(/[\r\u0085\u2028\u2029]/g,`
`)}function $c(t){if(t=t||{},t.locator===void 0&&(t.locator=!0),this.assign=t.assign||on.assign,this.domHandler=t.domHandler||yo,this.onError=t.onError||t.errorHandler,t.errorHandler&&typeof t.errorHandler!="function")throw new TypeError("errorHandler object is no longer supported, switch to onError!");t.errorHandler&&t.errorHandler("warning","The `errorHandler` option has been deprecated, use `onError` instead!",this),this.normalizeLineEndings=t.normalizeLineEndings||Tc,this.locator=!!t.locator,this.xmlns=this.assign(Object.create(null),t.xmlns)}$c.prototype.parseFromString=function(t,e){if(!mm(e))throw new TypeError('DOMParser.parseFromString: the provided mimeType "'+e+'" is not valid.');var n=this.assign(Object.create(null),this.xmlns),r=Sc.XML_ENTITIES,o=n[""]||null;pm(e)?(r=Sc.HTML_ENTITIES,o=Ri.HTML):e===Ic.XML_SVG_IMAGE&&(o=Ri.SVG),n[""]=o,n.xml=n.xml||Ri.XML;var i=new this.domHandler({mimeType:e,defaultNamespace:o,onError:this.onError}),s=this.locator?{}:void 0;this.locator&&i.setDocumentLocator(s);var a=new hm;a.errorHandler=i,a.domBuilder=i;var c=!on.isHTMLMimeType(e);return c&&typeof t!="string"&&a.errorHandler.fatalError("source is not a string"),a.parse(this.normalizeLineEndings(String(t)),n,r),i.doc.documentElement||a.errorHandler.fatalError("missing root element"),i.doc};function yo(t){var e=t||{};this.mimeType=e.mimeType||Ic.XML_APPLICATION,this.defaultNamespace=e.defaultNamespace||null,this.cdata=!1,this.currentElement=void 0,this.doc=void 0,this.locator=void 0,this.onError=e.onError}function qn(t,e){e.lineNumber=t.lineNumber,e.columnNumber=t.columnNumber}yo.prototype={startDocument:function(){var t=new um;this.doc=fm(this.mimeType)?t.createHTMLDocument(!1):t.createDocument(this.defaultNamespace,"")},startElement:function(t,e,n,r){var o=this.doc,i=o.createElementNS(t,n||e),s=r.length;go(this,i),this.currentElement=i,this.locator&&qn(this.locator,i);for(var a=0;a<s;a++){var t=r.getURI(a),c=r.getValue(a),n=r.getQName(a),l=o.createAttributeNS(t,n);this.locator&&qn(r.getLocator(a),l),l.value=l.nodeValue=c,i.setAttributeNode(l)}},endElement:function(t,e,n){this.currentElement=this.currentElement.parentNode},startPrefixMapping:function(t,e){},endPrefixMapping:function(t){},processingInstruction:function(t,e){var n=this.doc.createProcessingInstruction(t,e);this.locator&&qn(this.locator,n),go(this,n)},ignorableWhitespace:function(t,e,n){},characters:function(t,e,n){if(t=kc.apply(this,arguments),t){if(this.cdata)var r=this.doc.createCDATASection(t);else var r=this.doc.createTextNode(t);this.currentElement?this.currentElement.appendChild(r):/^\s*$/.test(t)&&this.doc.appendChild(r),this.locator&&qn(this.locator,r)}},skippedEntity:function(t){},endDocument:function(){this.doc.normalize()},setDocumentLocator:function(t){t&&(t.lineNumber=0),this.locator=t},comment:function(t,e,n){t=kc.apply(this,arguments);var r=this.doc.createComment(t);this.locator&&qn(this.locator,r),go(this,r)},startCDATA:function(){this.cdata=!0},endCDATA:function(){this.cdata=!1},startDTD:function(t,e,n,r){var o=this.doc.implementation;if(o&&o.createDocumentType){var i=o.createDocumentType(t,e,n,r);this.locator&&qn(this.locator,i),go(this,i),this.doc.doctype=i}},reportError:function(t,e){if(typeof this.onError=="function")try{this.onError(t,e,this)}catch(n){throw new Ac("Reporting "+t+' "'+e+'" caused '+n,this.locator)}else console.error("[xmldom "+t+"]	"+e,gm(this.locator))},warning:function(t){this.reportError("warning",t)},error:function(t){this.reportError("error",t)},fatalError:function(t,e){throw this.reportError("fatalError",t),new Ac(t,this.locator,e)}};function gm(t){if(t)return`
@#[line:`+t.lineNumber+",col:"+t.columnNumber+"]"}function kc(t,e,n){return typeof t=="string"?t.substr(e,n):t.length>=e+n||e?new java.lang.String(t,e,n)+"":t}"endDTD,startEntity,endEntity,attributeDecl,elementDecl,externalEntityDecl,internalEntityDecl,resolveEntity,getExternalSubset,notationDecl,unparsedEntityDecl".replace(/\w+/g,function(t){yo.prototype[t]=function(){return null}});function go(t,e){t.currentElement?t.currentElement.appendChild(e):t.doc.appendChild(e)}function ym(t){if(t==="error")throw"onErrorStopParsing"}function bm(){throw"onWarningStopParsing"}jn.__DOMHandler=yo;jn.DOMParser=$c;jn.normalizeLineEndings=Tc;jn.onErrorStopParsing=ym;jn.onWarningStopParsing=bm});var Bc=se(ue=>{"use strict";var Wn=nn();ue.assign=Wn.assign;ue.hasDefaultHTMLNamespace=Wn.hasDefaultHTMLNamespace;ue.isHTMLMimeType=Wn.isHTMLMimeType;ue.isValidMimeType=Wn.isValidMimeType;ue.MIME_TYPE=Wn.MIME_TYPE;ue.NAMESPACE=Wn.NAMESPACE;var bo=hr();ue.DOMException=bo.DOMException;ue.DOMExceptionName=bo.DOMExceptionName;ue.ExceptionCode=bo.ExceptionCode;ue.ParseError=bo.ParseError;var Oe=Mi();ue.Attr=Oe.Attr;ue.CDATASection=Oe.CDATASection;ue.CharacterData=Oe.CharacterData;ue.Comment=Oe.Comment;ue.Document=Oe.Document;ue.DocumentFragment=Oe.DocumentFragment;ue.DocumentType=Oe.DocumentType;ue.DOMImplementation=Oe.DOMImplementation;ue.Element=Oe.Element;ue.Entity=Oe.Entity;ue.EntityReference=Oe.EntityReference;ue.LiveNodeList=Oe.LiveNodeList;ue.NamedNodeMap=Oe.NamedNodeMap;ue.Node=Oe.Node;ue.NodeList=Oe.NodeList;ue.Notation=Oe.Notation;ue.ProcessingInstruction=Oe.ProcessingInstruction;ue.Text=Oe.Text;ue.XMLSerializer=Oe.XMLSerializer;var wo=Nc();ue.DOMParser=wo.DOMParser;ue.normalizeLineEndings=wo.normalizeLineEndings;ue.onErrorStopParsing=wo.onErrorStopParsing;ue.onWarningStopParsing=wo.onWarningStopParsing});var Lt=se((ow,Mc)=>{"use strict";var{DOMParser:wm,XMLSerializer:sn}=Bc(),Oc="http://schemas.microsoft.com/winfx/2006/xaml";function ae(t,e){for(let n=0;n<t.childNodes.length;n++){let r=t.childNodes[n];if(r.nodeType===1&&r.localName===e)return r}return null}function vt(t){if(!t)return null;for(let e=0;e<t.childNodes.length;e++)if(t.childNodes[e].nodeType===1)return t.childNodes[e];return null}function vm(t){return t.getAttributeNS(Oc,"Name")||t.getAttribute("x:Name")||null}function Em(t){return t.getAttributeNS(Oc,"Key")||t.getAttribute("x:Key")||null}function xm(t){let e=ae(t,"VisualPropertiesStorage");if(e)return e;for(let n=0;n<t.childNodes.length;n++){let r=t.childNodes[n];if(!(r.nodeType!==1||!r.localName.includes("."))&&(e=ae(r,"VisualPropertiesStorage"),e))return e}return null}function Dm(t){let e=xm(t);if(!e)return{x:0,y:0};let n=0,r=0;for(let o=0;o<e.childNodes.length;o++){let i=e.childNodes[o];if(i.nodeType!==1)continue;let s=Em(i);s==="ElementX"&&(n=parseFloat(i.textContent)||0),s==="ElementY"&&(r=parseFloat(i.textContent)||0)}return{x:n,y:r}}function an(t){let e=ae(t,"DirectiveStep.Action");if(e)return vt(e);for(let n=0;n<t.childNodes.length;n++){let r=t.childNodes[n];if(r.nodeType===1&&!(r.localName.includes(".")||r.localName==="VisualPropertiesStorage"))return r}return null}function vo(t){let e=ae(t,"DirectiveCondition.Condition");if(e)return vt(e);for(let n=0;n<t.childNodes.length;n++){let r=t.childNodes[n];if(r.nodeType===1&&!(r.localName.includes(".")||r.localName==="VisualPropertiesStorage"))return r}return null}var Cm={CustomCodeAction:"Execute Custom Code",EnableDirectivesAction:"Enable Post Directive",RaiseExceptionAction:"Raise Exception",SetDataFieldAction:"Set Data Field",CallMethodAction:"Invoke BO Method",CompleteMethodCallAction:"Complete Method Call",SendEmailAction:"Send E-mail",ActivityTrackingAction:"Activity Tracking",LogMessageAction:"Log Message",ShowMessageAction:"Show Message",AttachDataTagAction:"Attach Data Tag",RemoveDataTagAction:"Remove Data Tag",AttachHoldAction:"Attach Hold",RemoveHoldsAction:"Remove Holds",EnablePostDirectiveAction:"Enable Post Directive",InvokeFunctionAction:"Invoke Function",InvokeExternalMethodAction:"Invoke External Method"},Sm={CustomCodeCondition:"C# Condition",FieldCondition:"Field Condition"};function Lc(t){if(!t)return null;let e=t.localName,n={};for(let u=0;u<t.attributes.length;u++){let p=t.attributes[u];p.name.startsWith("xmlns")||(n[p.name]=p.value)}let r=t.hasAttribute("Code")?t.getAttribute("Code"):null,o=null,i=vt(t);i&&i.localName==="String"&&(o=i.textContent);let s=null,a=null;if(e==="SetBpmDataFieldAction"){let u=ae(t,e+".Expression");if(u){let y=ae(u,"ExpressionDefinition");y&&(s=y.getAttribute("Text"))}let p=ae(t,e+".Field");if(p){let y=ae(p,"ColumnInfo");y&&(a={tableName:y.getAttribute("TableName"),columnName:y.getAttribute("ColumnName")})}}let c=null;if(e==="InvokeEpicorFunctionAction2"||e==="InvokeEpicorFunctionAction"){c=[];for(let u of["InputParameters","OutputParameters"]){let p=ae(t,e+"."+u);if(!p)continue;let y=ae(p,"Array")||p;for(let A=0;A<y.childNodes.length;A++){let C=y.childNodes[A];if(C.nodeType!==1||C.localName!=="ParameterBinding2")continue;let B=ae(C,"ParameterBinding2.BindingTarget"),P=B?ae(B,"VariableBindingTarget"):null;c.push({paramName:C.getAttribute("ParameterName")||"",paramDirection:C.getAttribute("ParameterDirection")||"Input",variableName:P&&P.getAttribute("VariableName")||""})}}}let l=null;if(e==="ConditionBlock"){l=[];let p=ae(t,"ConditionBlock.Items")||t;for(let y=0;y<p.childNodes.length;y++){let A=p.childNodes[y];if(A.nodeType!==1||A.localName!=="ConditionBlockItem")continue;let C=A.getAttribute("Operator")||"None",B=ae(A,"ConditionBlockItem.Condition"),P=B?vt(B):null;if(!P)continue;let q=P.localName,E={};for(let f=0;f<P.attributes.length;f++){let w=P.attributes[f];w.name.startsWith("xmlns")||(E[w.name]=w.value)}let S=null,N=ae(P,q+".Expression");if(N){let f=ae(N,"ExpressionDefinition");f&&(S=f.getAttribute("Text"))}let U=null,z=ae(P,q+".Field");if(z){let f=ae(z,"ColumnInfo");f&&(U={tableName:f.getAttribute("TableName"),columnName:f.getAttribute("ColumnName")})}l.push({localName:q,attrs:E,itemOperator:C,expressionText:S,fieldInfo:U})}}return{localName:e,attrs:n,code:r,message:o,conditions:l,actionExpressionText:s,actionFieldInfo:a,paramBindings:c,label:Cm[e]||Sm[e]||e}}function Am(t){for(let e=0;e<t.childNodes.length;e++){let n=t.childNodes[e];if(n.nodeType===1&&n.localName.endsWith(".StartNode"))return vt(n)}for(let e=0;e<t.childNodes.length;e++){let n=t.childNodes[e];if(n.nodeType===1&&(n.localName==="DirectiveStep"||n.localName==="DirectiveCondition"))return n}return null}function Bt(t){if(!t)return null;let e=new wm({onError:(c,l)=>{if(c==="fatalError")throw new Error(l)}}).parseFromString(t,"text/xml"),n=e.documentElement;if(!n)return null;let r=[],o=[],i=new Set;function s(c,l,u){if(!c||c.localName==="Null"||c.getAttribute("x:Null")!==null)return;let p=vm(c)||`_node${r.length}`;if(i.has(p)){l!==null&&o.push({from:l,to:p,label:u});return}i.add(p),l!==null&&o.push({from:l,to:p,label:u});let{x:y,y:A}=Dm(c);if(c.localName==="DirectiveCondition"){r.push({id:p,type:"condition",widget:Lc(vo(c)),x:y,y:A,_el:c});let C=ae(c,"DirectiveCondition.True"),B=ae(c,"DirectiveCondition.False"),P=C?vt(C):null;P?s(P,p,"True"):o.push({from:p,to:null,label:"True"});let q=c.getAttribute("False"),E=B?vt(B):null;E?s(E,p,"False"):(!q||q==="{x:Null}")&&o.push({from:p,to:null,label:"False"})}else if(c.localName==="DirectiveStep"){r.push({id:p,type:"step",widget:Lc(an(c)),x:y,y:A,_el:c});let C=ae(c,"DirectiveStep.Next");C&&s(vt(C),p,null)}}let a=Am(n);return a&&s(a,null,null),{nodes:r,edges:o,startNodeId:r[0]?.id??null,doc:e,root:n}}var km=new Set(["CustomCodeAction","CustomCodeCondition"]);function Fc(t){return!!t&&km.has(t.localName)}function _c(t){if(!t)return!1;let e=String(t).trimStart().slice(0,400);return e.startsWith("<")&&/Directive(Step|Condition|Definition)/.test(e)}function Im(t){if(!_c(t))return null;let e;try{e=Bt(t)}catch{return null}if(!e||e.nodes.length===0)return null;let n=e.nodes.filter(r=>Fc(r.widget)).map(r=>({id:r.id,type:r.type,label:r.widget.label,localName:r.widget.localName,code:r.widget.code||""}));return{nodeCount:e.nodes.length,codeNodes:n,onlyCustomCode:e.nodes.length===1&&n.length===1}}function Tm(t,e,n){let r=Bt(t);if(!r)throw new Error("Failed to parse directive XAML");let o=r.nodes.find(s=>s.id===e);if(!o)throw new Error(`Node "${e}" not found`);let i=o.type==="condition"?vo(o._el):an(o._el);if(!i)throw new Error(`No widget element found in node "${e}"`);if(!i.hasAttribute("Code"))throw new Error(`Widget ${i.localName} has no Code attribute`);return i.setAttribute("Code",n),new sn().serializeToString(r.doc)}function $m(t,e,n){let r=Bt(t);if(!r)throw new Error("Failed to parse directive XAML");let o=r.nodes.find(a=>a.id===e);if(!o||o.type!=="step")throw new Error(`Step node "${e}" not found`);let i=an(o._el);if(!i||i.localName!=="RaiseExceptionAction")throw new Error(`Node "${e}" is not a RaiseExceptionAction`);let s=vt(i);return s&&s.localName==="String"&&(s.textContent=n),new sn().serializeToString(r.doc)}function Nm(t,e,n){let r=Bt(t);if(!r)throw new Error("Failed to parse directive XAML");let o=r.nodes.find(l=>l.id===e);if(!o)throw new Error(`Node "${e}" not found`);let i=o.type==="condition"?vo(o._el):an(o._el);if(!i||i.localName!=="ConditionBlock")throw new Error("Not a ConditionBlock node");let a=ae(i,"ConditionBlock.Items")||i,c=[];for(let l=0;l<a.childNodes.length;l++){let u=a.childNodes[l];u.nodeType===1&&u.localName==="ConditionBlockItem"&&c.push(u)}for(let{index:l,conditionAttrs:u,expressionText:p,itemOperator:y,fieldInfo:A}of n){let C=c[l];if(!C)continue;y!==void 0&&C.setAttribute("Operator",y);let B=ae(C,"ConditionBlockItem.Condition"),P=B?vt(B):null;if(P){if(u)for(let[q,E]of Object.entries(u))P.setAttribute(q,E);if(p!==void 0){let q=ae(P,P.localName+".Expression");if(q){let E=ae(q,"ExpressionDefinition");E&&E.setAttribute("Text",p)}}if(A){let q=ae(P,P.localName+".Field");if(q){let E=ae(q,"ColumnInfo");E&&(A.tableName!==void 0&&E.setAttribute("TableName",A.tableName),A.columnName!==void 0&&E.setAttribute("ColumnName",A.columnName))}}}}return new sn().serializeToString(r.doc)}function Bm(t,e,n){let r=Bt(t);if(!r)throw new Error("Failed to parse directive XAML");let o=r.nodes.find(s=>s.id===e);if(!o)throw new Error(`Node "${e}" not found`);let i=o.type==="condition"?vo(o._el):an(o._el);if(!i)throw new Error(`No widget element found in node "${e}"`);for(let[s,a]of Object.entries(n))i.setAttribute(s,a);return new sn().serializeToString(r.doc)}function Lm(t,e,n,r){let o=Bt(t);if(!o)throw new Error("Failed to parse directive XAML");let i=o.nodes.find(a=>a.id===e);if(!i)throw new Error(`Node "${e}" not found`);let s=an(i._el);if(!s)throw new Error(`No action element found in node "${e}"`);for(let[a,c]of Object.entries(n))s.setAttribute(a,c);for(let{paramName:a,variableName:c}of r)for(let l of["InputParameters","OutputParameters"]){let u=ae(s,s.localName+"."+l);if(!u)continue;let p=ae(u,"Array")||u;for(let y=0;y<p.childNodes.length;y++){let A=p.childNodes[y];if(A.nodeType!==1||A.localName!=="ParameterBinding2"||A.getAttribute("ParameterName")!==a)continue;let C=ae(A,"ParameterBinding2.BindingTarget"),B=C?ae(C,"VariableBindingTarget"):null;B&&B.setAttribute("VariableName",c)}}return new sn().serializeToString(o.doc)}function Om(t,e,n,r){let o=Bt(t);if(!o)throw new Error("Failed to parse directive XAML");let i=o.nodes.find(a=>a.id===e);if(!i)throw new Error(`Node "${e}" not found`);let s=an(i._el);if(!s)throw new Error(`No action element found in node "${e}"`);if(n!==void 0){let a=ae(s,s.localName+".Expression");if(a){let c=ae(a,"ExpressionDefinition");c&&c.setAttribute("Text",n)}}if(r){let a=ae(s,s.localName+".Field");if(a){let c=ae(a,"ColumnInfo");c&&(r.tableName!==void 0&&c.setAttribute("TableName",r.tableName),r.columnName!==void 0&&c.setAttribute("ColumnName",r.columnName))}}return new sn().serializeToString(o.doc)}var Fm=new Set(["Id","ValidationState","IsNewRow","RowMod","BitFlag","SysRevID","SysRowID","Code"]);function _m(t,e){let n=[];if(!t)return n.push(e+"(no widget)"),n;let r=Object.entries(t.attrs||{}).filter(([o])=>!o.startsWith("xmlns")&&!o.startsWith("x:")&&!Fm.has(o)).sort(([o],[i])=>o.localeCompare(i));for(let[o,i]of r)n.push(e+o+" = "+i);t.message!=null&&n.push(e+"Message = "+t.message),t.actionFieldInfo&&n.push(e+"Field = "+(t.actionFieldInfo.tableName||"")+"."+(t.actionFieldInfo.columnName||"")),t.actionExpressionText!=null&&n.push(e+"Expression = "+t.actionExpressionText);for(let o of t.paramBindings||[])n.push(e+"Param "+o.paramDirection+" "+o.paramName+" <-> "+o.variableName);if((t.conditions||[]).forEach((o,i)=>{let s=[];if(i>0&&s.push(o.itemOperator),s.push(o.localName),o.fieldInfo&&s.push((o.fieldInfo.tableName||"")+"."+(o.fieldInfo.columnName||"")),o.attrs&&o.attrs.Operator&&s.push(o.attrs.Operator),o.expressionText!=null&&s.push(o.expressionText),o.attrs&&o.attrs.Filter!==void 0&&s.push("["+o.attrs.Filter+"]"),n.push(e+"Condition "+(i+1)+": "+s.join(" ")),o.attrs&&o.attrs.Code)for(let a of String(o.attrs.Code).split(`
`))n.push(e+"  | "+a)}),t.code!=null){n.push(e+"Code:");for(let o of String(t.code).split(`
`))n.push(e+"  | "+o)}return n}function Mm(t){let e;try{e=Bt(t)}catch{return null}if(!e||e.nodes.length===0)return null;let n=new Map(e.nodes.map((i,s)=>[i.id,s+1])),r=i=>i==null?"(end)":"["+(n.get(i)??"?")+"]",o=[];return e.nodes.forEach((i,s)=>{o.push("["+(s+1)+"] "+(i.type==="condition"?"Condition":"Step")+": "+(i.widget?.label||i.widget?.localName||"(unknown)")),o.push(..._m(i.widget,"    "));for(let a of e.edges.filter(c=>c.from===i.id))o.push("    "+(a.label?a.label+" -> ":"-> ")+r(a.to));o.push("")}),o.join(`
`)}var Pm=t=>new sn().serializeToString(t);Mc.exports={serialize:Pm,parseDirective:Bt,summarizeFlow:Im,looksLikeFlowXaml:_c,isCustomCodeWidget:Fc,setNodeCode:Tm,setRaiseExceptionMessage:$m,setNodeAttrs:Bm,setConditionChildren:Nm,setInvokeFunctionAction:Lm,setActionField:Om,directiveToCanonicalText:Mm}});var Et=se((iw,qc)=>{"use strict";var{looksLikeFlowXaml:Pc,summarizeFlow:Rc,setNodeCode:Rm}=Lt();function Ui(t){let e=t==null?"":String(t);if(!e.trim())return{kind:"code",code:"",usings:"",flow:null};if(Pc(e)){let r=Rc(e);return r?{kind:"flow",xaml:e,xamlProp:null,envelope:null,code:"",usings:"",flow:r}:{kind:"code",code:e,usings:"",flow:null,unparsedFlow:!0}}let n=null;try{n=JSON.parse(e)}catch{}if(n&&typeof n=="object"){for(let[r,o]of Object.entries(n)){if(typeof o!="string"||!Pc(o))continue;let i=Rc(o);if(i)return{kind:"flow",xaml:o,xamlProp:r,envelope:n,code:typeof n.Code=="string"?n.Code:"",usings:typeof n.Usings=="string"?n.Usings:"",flow:i}}return{kind:"code",code:n.Code||"",usings:n.Usings||"",flow:null}}return{kind:"code",code:e,usings:"",flow:null}}function Uc(t,e){if(t.kind!=="flow")throw new Error("Function body is not a widget flow");return t.xamlProp?JSON.stringify({...t.envelope,[t.xamlProp]:e}):e}function Um(t,e,n){let r=Ui(t);return Uc(r,Rm(r.xaml,e,n))}function qm(t){let e=Ui(t);return e.unparsedFlow?"":e.kind!=="flow"?e.code||"":e.flow.codeNodes.map(n=>(e.flow.codeNodes.length>1?`// \u2500\u2500 ${n.label} (${n.id}) \u2500\u2500
`:"")+n.code).join(`

`)}function jm(t){if(t.unparsedFlow)return"Unrecognised widget body";if(t.kind!=="flow")return"Code-based";if(t.flow.onlyCustomCode)return"Widget flow \u2014 custom code only";let e=t.flow.codeNodes.length;return`Widget flow \u2014 ${t.flow.nodeCount} widgets, ${e} with custom code`}function Wm(t){return String(t||"").replace(/\r\n?/g,`
`).split(`
`).map(e=>e.replace(/[ \t]+$/,"")).join(`
`).replace(/^\n+/,"").replace(/\n+$/,"")}qc.exports={describeBody:Ui,packFlowXaml:Uc,setBodyNodeCode:Um,bodyCodeText:qm,bodyKindLabel:jm,normalizeCode:Wm}});var jc=se(et=>{"use strict";var Hm=et&&et.__createBinding||(Object.create?(function(t,e,n,r){r===void 0&&(r=n);var o=Object.getOwnPropertyDescriptor(e,n);(!o||("get"in o?!e.__esModule:o.writable||o.configurable))&&(o={enumerable:!0,get:function(){return e[n]}}),Object.defineProperty(t,r,o)}):(function(t,e,n,r){r===void 0&&(r=n),t[r]=e[n]})),Vm=et&&et.__setModuleDefault||(Object.create?(function(t,e){Object.defineProperty(t,"default",{enumerable:!0,value:e})}):function(t,e){t.default=e}),zm=et&&et.__importStar||(function(){var t=function(e){return t=Object.getOwnPropertyNames||function(n){var r=[];for(var o in n)Object.prototype.hasOwnProperty.call(n,o)&&(r[r.length]=o);return r},t(e)};return function(e){if(e&&e.__esModule)return e;var n={};if(e!=null)for(var r=t(e),o=0;o<r.length;o++)r[o]!=="default"&&Hm(n,e,r[o]);return Vm(n,e),n}})();Object.defineProperty(et,"__esModule",{value:!0});et.EfxTreeProvider=et.FunctionNode=et.LibraryNode=void 0;var be=zm(require("vscode")),{describeBody:Km,bodyKindLabel:Gm}=Et(),Ir=class extends be.TreeItem{constructor(e){super(e.LibraryID,be.TreeItemCollapsibleState.Collapsed),this.library=e;let n=[];e.Published?n.push("$(cloud) Promoted"):n.push("Unpromoted / Editable"),e.Disabled&&n.push("$(circle-slash) Disabled"),e.LockedBy&&n.push(`$(lock) ${e.LockedBy}`),e.OwnedByCompany&&n.push(e.OwnedByCompany),this.description=e.Description||"",this.tooltip=[e.LibraryID,e.Description||"",`Status: ${e.Published?"Promoted":"Unpromoted / Editable"}`,e.LockedBy?`Locked by: ${e.LockedBy}`:"Unlocked",e.Disabled?"DISABLED":"",`Company: ${e.OwnedByCompany||"System"}`].filter(Boolean).join(`
`),this.contextValue=e.Published?"library-promoted":"library-unpromoted",e.Published?this.iconPath=new be.ThemeIcon("cloud",new be.ThemeColor("charts.green")):e.Disabled?this.iconPath=new be.ThemeIcon("circle-slash",new be.ThemeColor("charts.red")):e.LockedBy?this.iconPath=new be.ThemeIcon("lock",new be.ThemeColor("charts.yellow")):this.iconPath=new be.ThemeIcon("package")}};et.LibraryNode=Ir;var Eo=class extends be.TreeItem{constructor(e,n,r){super(n.FunctionID,be.TreeItemCollapsibleState.None),this.libraryId=e,this.func=n,this.signatures=r;let o=r.filter(c=>!c.Response).map(c=>c.ArgumentName),i=r.filter(c=>c.Response).map(c=>c.ArgumentName),s=Km(n.Body),a=s.kind==="flow"&&!s.flow.onlyCustomCode;this.description=[n.Description||"",a?`${s.flow.nodeCount} widgets`:""].filter(Boolean).join(" \xB7 "),this.tooltip=[`${n.LibraryID}.${n.FunctionID}`,n.Description||"",Gm(s),o.length?`Request: ${o.join(", ")}`:"Request: (none)",`Response: ${i.join(", ")}`,n.Disabled?"DISABLED":"",n.Invalid?"INVALID":""].filter(Boolean).join(`
`),this.contextValue=a?"function-widgets":"function",this.iconPath=new be.ThemeIcon(n.Invalid?"warning":n.Disabled?"circle-slash":a?"type-hierarchy":"symbol-function"),this.command=a?{command:"efx.openFunctionWidgets",title:"Open Widget Graph",arguments:[{libraryId:this.libraryId,func:this.func}]}:{command:"efx.pullFunction",title:"Pull Function",arguments:[{libraryId:this.libraryId,func:this.func,signatures:this.signatures}]}}},xo=class extends be.TreeItem{constructor(e,n){super(`Functions (${n})`,be.TreeItemCollapsibleState.Collapsed),this.libraryId=e,this.contextValue="function-group",this.iconPath=new be.ThemeIcon("symbol-function")}},cn=class extends be.TreeItem{constructor(e,n,r,o){super(`${r} (${o})`,be.TreeItemCollapsibleState.Collapsed),this.libraryId=e,this.kind=n,this.contextValue=`reference-group-${n}`;let i={tables:"database",services:"server",libraries:"library",assemblies:"package"};this.iconPath=new be.ThemeIcon(i[n]||"references")}},Hn=class extends be.TreeItem{constructor(e,n){let r="",o="",i="",s="references";e==="tables"?(r=n.TableID,o=n.Updatable?"Updatable":"Read-only",i=[n.TableID,`Updatable: ${n.Updatable?"Yes":"No"}`,`SysRowID: ${n.SysRowID||""}`].join(`
`),s=n.Updatable?"edit":"lock"):e==="services"?(r=n.ServiceID,o="Service",i=[n.ServiceID,`SysRowID: ${n.SysRowID||""}`].join(`
`),s="server"):e==="libraries"?(r=n.LibraryRef,o=n.Mode===1?"Read-only":n.Mode===2?"Hidden":"Normal",i=[n.LibraryRef,`Mode: ${n.Mode}`,`SysRowID: ${n.SysRowID||""}`].join(`
`),s="library"):e==="assemblies"&&(r=n.Assembly,o="Assembly",i=[n.Assembly,`SysRowID: ${n.SysRowID||""}`].join(`
`),s="package"),super(r||"(unknown)",be.TreeItemCollapsibleState.None),this.kind=e,this.row=n,this.description=o,this.tooltip=i,this.contextValue=`reference-item-${e}`,this.iconPath=new be.ThemeIcon(s)}};et.FunctionNode=Eo;var qi=class{constructor(e){this.client=e,this._onDidChangeTreeData=new be.EventEmitter,this.onDidChangeTreeData=this._onDidChangeTreeData.event,this.libraries=[],this.libraryCache=new Map}setClient(e){this.client=e}async refresh(){if(!this.client){be.window.showWarningMessage("EFx: Configure connection first (gear icon)");return}try{this.libraries=await this.client.getLibraryList(),this.libraryCache.clear(),this._onDidChangeTreeData.fire(void 0),be.window.showInformationMessage(`EFx: Loaded ${this.libraries.length} libraries`)}catch(e){be.window.showErrorMessage(`EFx: Failed to load libraries: ${e.message}`)}}async getLibraryTableset(e){if(this.client){if(this.libraryCache.has(e))return this.libraryCache.get(e);try{let n=await this.client.getLibrary(e);return this.libraryCache.set(e,n),n}catch(n){be.window.showErrorMessage(`EFx: Failed to load ${e}: ${n.message}`);return}}}invalidateCache(e){this.libraryCache.delete(e)}getTreeItem(e){return e}async getChildren(e){if(!this.client)return[];if(!e)return this.libraries.sort((n,r)=>n.LibraryID.localeCompare(r.LibraryID)).map(n=>new Ir(n));if(e instanceof Ir){let n=await this.getLibraryTableset(e.library.LibraryID);if(!n)return[];let r=[],o=n.EfxFunction||[],i=n.EfxRefTable||[],s=n.EfxRefService||[],a=n.EfxRefLibrary||[],c=n.EfxRefAssembly||[];return o.length>0,o.length>0&&r.push(new xo(e.library.LibraryID,o.length)),r.push(new cn(e.library.LibraryID,"tables","Tables",i.length)),r.push(new cn(e.library.LibraryID,"services","Services",s.length)),r.push(new cn(e.library.LibraryID,"libraries","Libraries",a.length)),r.push(new cn(e.library.LibraryID,"assemblies","Assemblies",c.length)),r}if(e instanceof xo){let n=await this.getLibraryTableset(e.libraryId);return n?(n.EfxFunction||[]).sort((r,o)=>r.FunctionID.localeCompare(o.FunctionID)).map(r=>{let o=(n.EfxFunctionSignature||[]).filter(i=>i.FunctionID===r.FunctionID);return new Eo(e.libraryId,r,o)}):[]}if(e instanceof cn){let n=await this.getLibraryTableset(e.libraryId);return n?e.kind==="tables"?(n.EfxRefTable||[]).sort((r,o)=>r.TableID.localeCompare(o.TableID)).map(r=>new Hn("tables",r)):e.kind==="services"?(n.EfxRefService||[]).sort((r,o)=>r.ServiceID.localeCompare(o.ServiceID)).map(r=>new Hn("services",r)):e.kind==="libraries"?(n.EfxRefLibrary||[]).sort((r,o)=>r.LibraryRef.localeCompare(o.LibraryRef)).map(r=>new Hn("libraries",r)):e.kind==="assemblies"?(n.EfxRefAssembly||[]).sort((r,o)=>r.Assembly.localeCompare(o.Assembly)).map(r=>new Hn("assemblies",r)):[]:[]}return[]}};et.EfxTreeProvider=qi});var Wc=se(xt=>{"use strict";var Ym=xt&&xt.__createBinding||(Object.create?(function(t,e,n,r){r===void 0&&(r=n);var o=Object.getOwnPropertyDescriptor(e,n);(!o||("get"in o?!e.__esModule:o.writable||o.configurable))&&(o={enumerable:!0,get:function(){return e[n]}}),Object.defineProperty(t,r,o)}):(function(t,e,n,r){r===void 0&&(r=n),t[r]=e[n]})),Jm=xt&&xt.__setModuleDefault||(Object.create?(function(t,e){Object.defineProperty(t,"default",{enumerable:!0,value:e})}):function(t,e){t.default=e}),Xm=xt&&xt.__importStar||(function(){var t=function(e){return t=Object.getOwnPropertyNames||function(n){var r=[];for(var o in n)Object.prototype.hasOwnProperty.call(n,o)&&(r[r.length]=o);return r},t(e)};return function(e){if(e&&e.__esModule)return e;var n={};if(e!=null)for(var r=t(e),o=0;o<r.length;o++)r[o]!=="default"&&Ym(n,e,r[o]);return Jm(n,e),n}})();Object.defineProperty(xt,"__esModule",{value:!0});xt.ExecuteViewProvider=void 0;var Qm=Xm(require("vscode")),ji=class{constructor(){this.view=null,this.loaded=!1,this.client=null,this.libraryId="",this.functionId="",this.signatures=[],this.companies=[],this.defaultCompany="",this.treeProvider=null,this.staging=!1}resolveWebviewView(e){this.view=e,e.webview.options={enableScripts:!0},e.webview.onDidReceiveMessage(async n=>{this.loaded&&(n.command==="execute"&&await this.execute(n.payload,n.company),n.command==="saveSignatures"&&await this.saveSignatures(n.signatures))}),e.onDidDispose(()=>{this.view=null}),e.webview.html=this.loaded?this.getHtml():this.getEmptyHtml()}async load(e,n,r,o,i,s,a,c=!1){this.client=e,this.libraryId=n,this.functionId=r,this.signatures=o,this.companies=Array.isArray(i)&&i.length>0?i:s?[s]:[],this.defaultCompany=s||this.companies[0]||"",this.treeProvider=a||null,this.staging=c,this.loaded=!0,await Qm.commands.executeCommand("efxExecuteView.focus"),this.view&&(this.view.webview.html=this.getHtml())}async execute(e,n){this.view.webview.postMessage({command:"executing"});try{let r=await this.client.executeFunction(this.libraryId,this.functionId,e,n||void 0,this.staging);this.view.webview.postMessage({command:"result",data:JSON.stringify(r,null,2),success:!0})}catch(r){this.view.webview.postMessage({command:"result",data:r.message,success:!1})}}async saveSignatures(e){this.view.webview.postMessage({command:"sigSaving"});try{let{saved:n,diagnostics:r,updatedSigs:o}=await this.client.saveSignatures(this.libraryId,this.functionId,e);if(!n){let s=(r||[]).map(a=>typeof a=="object"?a.Message||JSON.stringify(a):String(a));this.view.webview.postMessage({command:"sigError",error:s.join(`
`)||"Epicor rejected the signature change"});return}let i=this.signatures.filter(s=>s.FunctionID!==this.functionId);this.signatures=[...i,...o],this.treeProvider&&this.treeProvider.invalidateCache(this.libraryId),this.view.webview.postMessage({command:"sigSaved",signatures:o})}catch(n){this.view.webview.postMessage({command:"sigError",error:n.message})}}getHtml(){let e=this.signatures.filter(y=>!y.Response),n=this.signatures.filter(y=>y.Response),r={};for(let y of e)y.DataType.includes("Int")||y.DataType.includes("Decimal")||y.DataType.includes("Double")?r[y.ArgumentName]=0:y.DataType.includes("Boolean")?r[y.ArgumentName]=!1:y.DataType.includes("DataSet")||y.DataType.includes("DataTable")?r[y.ArgumentName]={}:r[y.ArgumentName]="";let o=e.map(y=>`<span class="param">${y.ArgumentName} <span class="type">${y.DataType.split(".").pop()}${y.Optional?"?":""}</span></span>`).join("")||'<span class="param none">No request parameters</span>',i=n.map(y=>`<span class="param">${y.ArgumentName} <span class="type">${y.DataType.split(".").pop()}</span></span>`).join(""),s=(this.companies||[]).map(y=>`<option value="${y}"${y===this.defaultCompany?" selected":""}>${y}</option>`).join(""),a=this.companies&&this.companies.length>0?`<div class="company-row">
        <label for="companySelect">Company</label>
        <select id="companySelect">${s}</select>
        <button class="btn-secondary" id="toggleSigBtn" onclick="toggleSigEditor()">\u2699 Edit Signatures</button>
    </div>`:`<div class="company-row">
        <button class="btn-secondary" id="toggleSigBtn" onclick="toggleSigEditor()">\u2699 Edit Signatures</button>
    </div>`,c=y=>({ArgumentName:y.ArgumentName,DataType:y.DataType||"System.String",Optional:!!y.Optional,Response:!!y.Response,Order:y.Order??0}),l=JSON.stringify(e.map(c)),u=JSON.stringify(n.map(c)),p=[["System.String","String"],["System.Int32","Int32"],["System.Int64","Int64"],["System.Decimal","Decimal"],["System.Double","Double"],["System.Boolean","Boolean"],["System.DateTime","DateTime"],["System.Data.DataSet","DataSet"],["System.Data.DataTable","DataTable"]].map(([y,A])=>`<option value="${y}">${A}</option>`).join("")+'<option value="__custom__">Custom\u2026</option>';return`<!DOCTYPE html>
<html>
<head>
<style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
        font-family: var(--vscode-font-family);
        font-size: var(--vscode-font-size);
        color: var(--vscode-foreground);
        background: var(--vscode-editor-background);
        padding: 12px 14px;
    }
    .main-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 14px;
        align-items: start;
    }
    .left-col { min-width: 0; }
    .right-col {
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
    }
    .panel-box {
        border: 1px solid var(--vscode-panel-border);
        border-radius: 6px;
        padding: 10px 12px;
    }
    /* Stack into one column when the panel is too narrow for two. */
    @media (max-width: 720px) {
        .main-grid { grid-template-columns: 1fr; }
    }
    h2 {
        font-size: 14px;
        font-weight: 600;
        margin-bottom: 8px;
        color: var(--vscode-foreground);
    }
    .header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--vscode-panel-border);
    }
    .header h1 {
        font-size: 16px;
        font-weight: 600;
    }
    .header .lib {
        color: var(--vscode-descriptionForeground);
        font-size: 13px;
    }
    .company-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
    }
    .company-row label {
        font-size: 12px;
        color: var(--vscode-descriptionForeground);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    .company-row select {
        background: var(--vscode-dropdown-background);
        color: var(--vscode-dropdown-foreground);
        border: 1px solid var(--vscode-dropdown-border);
        border-radius: 3px;
        padding: 4px 8px;
        font-size: 13px;
        font-family: var(--vscode-font-family);
        cursor: pointer;
        min-width: 120px;
    }
    .company-row select:focus {
        outline: 1px solid var(--vscode-focusBorder);
    }
    .section {
        margin-bottom: 16px;
    }
    .params {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 8px;
    }
    .param {
        background: var(--vscode-badge-background);
        color: var(--vscode-badge-foreground);
        padding: 2px 8px;
        border-radius: 3px;
        font-size: 12px;
    }
    .param .type {
        opacity: 0.7;
        font-style: italic;
    }
    .param.none {
        opacity: 0.5;
        font-style: italic;
    }
    textarea {
        width: 100%;
        min-height: 110px;
        background: var(--vscode-input-background);
        color: var(--vscode-input-foreground);
        border: 1px solid var(--vscode-input-border);
        border-radius: 4px;
        padding: 8px;
        font-family: var(--vscode-editor-font-family);
        font-size: var(--vscode-editor-font-size);
        resize: vertical;
    }
    textarea:focus {
        outline: 1px solid var(--vscode-focusBorder);
    }
    button {
        background: var(--vscode-button-background);
        color: var(--vscode-button-foreground);
        border: none;
        padding: 8px 20px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 13px;
        font-weight: 600;
        margin-top: 8px;
    }
    button:hover {
        background: var(--vscode-button-hoverBackground);
    }
    button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
    .response-area {
        margin-top: 16px;
    }
    pre {
        background: var(--vscode-textCodeBlock-background);
        padding: 12px;
        border-radius: 4px;
        overflow-x: auto;
        white-space: pre-wrap;
        word-break: break-word;
        font-family: var(--vscode-editor-font-family);
        font-size: var(--vscode-editor-font-size);
        max-height: 260px;
        overflow-y: auto;
    }
    .error { color: var(--vscode-errorForeground); }
    .success { color: var(--vscode-testing-iconPassed); }
    .spinner { display: none; opacity: 0.7; }
    .spinner.active { display: inline; }
    .btn-secondary {
        background: var(--vscode-button-secondaryBackground, #3a3d41);
        color: var(--vscode-button-secondaryForeground, #ccc);
        border: none; border-radius: 4px; padding: 4px 10px;
        font-size: 12px; font-weight: 600; cursor: pointer; margin-top: 0;
    }
    .btn-secondary:hover { background: var(--vscode-button-secondaryHoverBackground, #45494e); }
    .btn-secondary.active { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
    .sig-editor { display: none; border: 1px solid var(--vscode-panel-border); border-radius: 4px; margin-bottom: 12px; overflow: hidden; }
    .sig-editor.open { display: block; }
    .sig-tabs { display: flex; border-bottom: 1px solid var(--vscode-panel-border); background: var(--vscode-sideBarSectionHeader-background, rgba(255,255,255,0.04)); }
    .sig-tab { padding: 6px 16px; font-size: 12px; font-weight: 600; cursor: pointer; border: none; background: transparent; color: var(--vscode-descriptionForeground); border-bottom: 2px solid transparent; margin-bottom: -1px; }
    .sig-tab:hover { color: var(--vscode-foreground); }
    .sig-tab.active { color: var(--vscode-foreground); border-bottom-color: var(--vscode-button-background); }
    .sig-col-headers { display: grid; grid-template-columns: 1fr 150px 65px auto; gap: 6px; padding: 5px 10px 3px; border-bottom: 1px solid var(--vscode-panel-border); font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; color: var(--vscode-descriptionForeground); }
    .sig-rows { padding: 6px 8px; display: flex; flex-direction: column; gap: 5px; min-height: 30px; }
    .sig-row { display: grid; grid-template-columns: 1fr 150px 65px auto; gap: 6px; align-items: start; }
    .sig-row input, .sig-row select { background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 3px; padding: 3px 6px; font-size: 12px; font-family: var(--vscode-font-family); width: 100%; }
    .sig-row input:focus, .sig-row select:focus { outline: 1px solid var(--vscode-focusBorder); }
    .type-cell { display: flex; flex-direction: column; gap: 3px; }
    .opt-label { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--vscode-descriptionForeground); padding-top: 4px; cursor: pointer; }
    .sig-empty { font-size: 12px; color: var(--vscode-descriptionForeground); padding: 10px; font-style: italic; }
    .sig-footer { padding: 7px 8px; border-top: 1px solid var(--vscode-panel-border); display: flex; gap: 6px; align-items: center; flex-wrap: wrap; background: var(--vscode-sideBarSectionHeader-background, rgba(255,255,255,0.03)); }
    .sig-footer input, .sig-footer select { background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 3px; padding: 3px 7px; font-size: 12px; font-family: var(--vscode-font-family); }
    #newArgName { flex: 1; min-width: 90px; }
    #newDataType { min-width: 120px; }
    #newCustomType { flex: 1.5; min-width: 100px; display: none; }
    .add-btn { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; border-radius: 3px; padding: 3px 10px; font-size: 13px; font-weight: bold; cursor: pointer; }
    .add-btn:hover { background: var(--vscode-button-hoverBackground); }
    .btn-icon { background: transparent; color: var(--vscode-foreground); border: none; padding: 2px 5px; font-size: 13px; border-radius: 3px; opacity: 0.65; cursor: pointer; }
    .btn-icon:hover { opacity: 1; background: var(--vscode-toolbar-hoverBackground, rgba(255,255,255,0.1)); }
    .sig-save-bar { display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-top: 1px solid var(--vscode-panel-border); flex-wrap: wrap; }
    .sig-status { font-size: 12px; flex: 1; }
    .sig-status.ok { color: var(--vscode-testing-iconPassed); }
    .sig-status.err { color: var(--vscode-errorForeground); }
    .sig-status.saving { color: var(--vscode-descriptionForeground); font-style: italic; }
    .btn-save { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; border-radius: 4px; padding: 5px 14px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .btn-save:hover { background: var(--vscode-button-hoverBackground); }
    .btn-save:disabled { opacity: 0.5; cursor: not-allowed; }
    .staging-badge {
        background: var(--vscode-statusBarItem-warningBackground, #cc6600);
        color: var(--vscode-statusBarItem-warningForeground, #fff);
        font-size: 10px; font-weight: 700; padding: 2px 7px;
        border-radius: 3px; letter-spacing: 0.4px; text-transform: uppercase;
    }
    .response-header {
        display: flex; align-items: center; gap: 8px; margin-bottom: 6px;
    }
    .response-header h2 { margin-bottom: 0; }
    .btn-copy {
        background: transparent;
        color: var(--vscode-descriptionForeground);
        border: 1px solid var(--vscode-panel-border);
        border-radius: 3px; padding: 2px 8px; font-size: 11px; font-weight: 600;
        cursor: pointer; margin-top: 0;
    }
    .btn-copy:hover { color: var(--vscode-foreground); background: var(--vscode-toolbar-hoverBackground, rgba(255,255,255,0.1)); }
    .btn-copy.copied { color: var(--vscode-testing-iconPassed); border-color: var(--vscode-testing-iconPassed); }
    .dataset-table-wrap {
        margin-top: 8px; border: 1px solid var(--vscode-panel-border); border-radius: 4px; overflow: hidden;
    }
    .grid-box .dataset-table-wrap { margin-top: 8px; }
    .grid-box .dataset-empty { margin-top: 8px; padding: 8px 2px; }
    .dataset-tabs {
        display: flex; background: var(--vscode-sideBarSectionHeader-background, rgba(255,255,255,0.04));
        border-bottom: 1px solid var(--vscode-panel-border); flex-wrap: wrap;
    }
    .dataset-tab {
        padding: 5px 14px; font-size: 11px; font-weight: 600; cursor: pointer;
        border: none; background: transparent; color: var(--vscode-descriptionForeground);
        border-bottom: 2px solid transparent; margin-bottom: -1px;
    }
    .dataset-tab.active { color: var(--vscode-foreground); border-bottom-color: var(--vscode-button-background); }
    .dataset-table-container { overflow-x: auto; max-height: 300px; overflow-y: auto; }
    table.dataset-table { border-collapse: collapse; font-size: 12px; width: 100%; }
    table.dataset-table th {
        background: var(--vscode-sideBarSectionHeader-background, rgba(255,255,255,0.06));
        padding: 5px 10px; text-align: left; font-weight: 600; font-size: 11px;
        border-bottom: 1px solid var(--vscode-panel-border);
        white-space: nowrap; position: sticky; top: 0;
    }
    table.dataset-table td {
        padding: 4px 10px; border-bottom: 1px solid var(--vscode-panel-border, rgba(255,255,255,0.06));
        max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        font-family: var(--vscode-editor-font-family); font-size: 12px;
    }
    table.dataset-table tr:last-child td { border-bottom: none; }
    table.dataset-table tr:hover td { background: var(--vscode-list-hoverBackground); }
    .dataset-empty { padding: 10px; font-size: 12px; color: var(--vscode-descriptionForeground); font-style: italic; }
</style>
</head>
<body>
    <div class="header">
        <h1>\u25B6 ${this.functionId}</h1>
        <span class="lib">${this.libraryId}</span>
        ${this.staging?'<span class="staging-badge">staging</span>':""}
    </div>

    <div class="main-grid">
        <div class="left-col">
            ${a}

            <div class="sig-editor" id="sigEditor">
                <div class="sig-tabs">
                    <button class="sig-tab active" id="tabReq"  onclick="switchTab('request')">Request Params</button>
                    <button class="sig-tab"        id="tabResp" onclick="switchTab('response')">Response Params</button>
                </div>
                <div class="sig-col-headers"><span>Argument Name</span><span>Data Type</span><span>Optional</span><span></span></div>
                <div class="sig-rows" id="sigRows"></div>
                <div class="sig-footer">
                    <input  id="newArgName"    placeholder="ArgumentName" />
                    <select id="newDataType">${p}</select>
                    <input  id="newCustomType" placeholder="Full .NET type name" />
                    <button class="add-btn" onclick="addSigRow()">\uFF0B Add</button>
                </div>
                <div class="sig-save-bar">
                    <span class="sig-status" id="sigStatus"></span>
                    <button class="btn-save" id="saveBtn" onclick="saveSignatures()">\u{1F4BE} Save to Epicor</button>
                </div>
            </div>

            <div class="section">
                <h2>Request Parameters</h2>
                <div class="params">${o}</div>
                <textarea id="payload" spellcheck="false">${JSON.stringify(r,null,2)}</textarea>
            </div>

            ${i?`<div class="section">
                <h2>Response Parameters</h2>
                <div class="params">${i}</div>
            </div>`:""}

            <button id="executeBtn" onclick="doExecute()">
                Execute
            </button>
            <span class="spinner" id="spinner">\u23F3 Running...</span>
        </div>

        <div class="right-col">
            <div class="panel-box response-box">
                <div class="response-header">
                    <h2>Response Object</h2>
                    <button class="btn-copy" id="copyBtn" onclick="copyResponse()" title="Copy response to clipboard">\u2398 Copy</button>
                </div>
                <pre id="response">\u2014 No response yet \u2014</pre>
            </div>
            <div class="panel-box grid-box">
                <h2>Rendered Grid</h2>
                <div id="datasetWrap" class="dataset-table-wrap" style="display:none"></div>
                <div id="datasetEmpty" class="dataset-empty">\u2014 Run a function that returns tabular data \u2014</div>
            </div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        const staging = ${this.staging?"true":"false"};

        let reqSigs  = ${l};
        let respSigs = ${u};
        let activeTab  = 'request';
        let editorOpen = false;

        function toggleSigEditor() {
            editorOpen = !editorOpen;
            document.getElementById('sigEditor').className  = 'sig-editor' + (editorOpen ? ' open' : '');
            document.getElementById('toggleSigBtn').className = 'btn-secondary' + (editorOpen ? ' active' : '');
            if (editorOpen) renderSigRows();
        }
        function switchTab(tab) {
            activeTab = tab;
            document.getElementById('tabReq').className  = 'sig-tab' + (tab === 'request'  ? ' active' : '');
            document.getElementById('tabResp').className = 'sig-tab' + (tab === 'response' ? ' active' : '');
            renderSigRows();
        }
        const knownTypes = [
            'System.String','System.Int32','System.Int64','System.Decimal',
            'System.Double','System.Boolean','System.DateTime',
            'System.Data.DataSet','System.Data.DataTable'
        ];
        function renderSigRows() {
            const sigs = activeTab === 'request' ? reqSigs : respSigs;
            const container = document.getElementById('sigRows');
            container.innerHTML = '';
            if (sigs.length === 0) { container.innerHTML = '<div class="sig-empty">No parameters \u2014 use \uFF0B Add below.</div>'; return; }
            sigs.forEach((sig, idx) => {
                const row = document.createElement('div');
                row.className = 'sig-row';
                const nameInput = document.createElement('input');
                nameInput.value = sig.ArgumentName;
                nameInput.addEventListener('change', () => { sig.ArgumentName = nameInput.value.trim(); setSigStatus(''); });
                const isKnown = knownTypes.includes(sig.DataType);
                const typeCell = document.createElement('div');
                typeCell.className = 'type-cell';
                const typeSelect = document.createElement('select');
                knownTypes.forEach(t => { const o = document.createElement('option'); o.value = t; o.textContent = t.replace('System.Data.','').replace('System.',''); if (t === sig.DataType) o.selected = true; typeSelect.appendChild(o); });
                const customOpt = document.createElement('option'); customOpt.value = '__custom__'; customOpt.textContent = isKnown ? 'Custom\u2026' : sig.DataType; if (!isKnown) customOpt.selected = true; typeSelect.appendChild(customOpt);
                const customInput = document.createElement('input'); customInput.placeholder = 'Full .NET type'; customInput.value = isKnown ? '' : sig.DataType; customInput.style.display = isKnown ? 'none' : '';
                customInput.addEventListener('change', () => { if (customInput.value.trim()) sig.DataType = customInput.value.trim(); setSigStatus(''); });
                typeSelect.addEventListener('change', () => { if (typeSelect.value === '__custom__') { customInput.style.display = ''; customInput.focus(); } else { customInput.style.display = 'none'; sig.DataType = typeSelect.value; setSigStatus(''); } });
                typeCell.appendChild(typeSelect); typeCell.appendChild(customInput);
                const optLabel = document.createElement('label'); optLabel.className = 'opt-label';
                const optCheck = document.createElement('input'); optCheck.type = 'checkbox'; optCheck.checked = !!sig.Optional;
                optCheck.addEventListener('change', () => { sig.Optional = optCheck.checked; setSigStatus(''); });
                optLabel.appendChild(optCheck); optLabel.appendChild(document.createTextNode(' Optional'));
                const removeBtn = document.createElement('button'); removeBtn.className = 'btn-icon'; removeBtn.textContent = '\u2715'; removeBtn.title = 'Remove';
                removeBtn.addEventListener('click', () => { (activeTab === 'request' ? reqSigs : respSigs).splice(idx, 1); renderSigRows(); setSigStatus(''); });
                row.appendChild(nameInput); row.appendChild(typeCell); row.appendChild(optLabel); row.appendChild(removeBtn);
                container.appendChild(row);
            });
        }
        function addSigRow() {
            const nameInput = document.getElementById('newArgName');
            const typeSelect = document.getElementById('newDataType');
            const customInput = document.getElementById('newCustomType');
            const name = nameInput.value.trim();
            if (!name) { nameInput.focus(); return; }
            const dataType = typeSelect.value === '__custom__' ? (customInput.value.trim() || 'System.String') : typeSelect.value;
            const sigs = activeTab === 'request' ? reqSigs : respSigs;
            sigs.push({ ArgumentName: name, DataType: dataType, Optional: false, Response: activeTab === 'response', Order: sigs.length });
            nameInput.value = ''; customInput.value = ''; customInput.style.display = 'none'; typeSelect.value = 'System.String';
            renderSigRows(); setSigStatus(''); nameInput.focus();
        }
        document.getElementById('newArgName').addEventListener('keydown', e => { if (e.key === 'Enter') addSigRow(); });
        document.getElementById('newDataType').addEventListener('change', function() {
            const ci = document.getElementById('newCustomType');
            ci.style.display = this.value === '__custom__' ? '' : 'none';
            if (this.value === '__custom__') ci.focus();
        });
        function saveSignatures() {
            reqSigs.forEach((s, i) => { s.Order = i; s.Response = false; });
            respSigs.forEach((s, i) => { s.Order = i; s.Response = true; });
            document.getElementById('saveBtn').disabled = true;
            setSigStatus('Saving to Epicor\u2026', 'saving');
            vscode.postMessage({ command: 'saveSignatures', signatures: [...reqSigs, ...respSigs] });
        }
        function setSigStatus(msg, kind) {
            const el = document.getElementById('sigStatus');
            el.textContent = msg;
            el.className = 'sig-status' + (kind ? ' ' + kind : '');
        }

        // \u2500\u2500 Copy response to clipboard \u2500\u2500
        function copyResponse() {
            const text = document.getElementById('response').textContent;
            if (!text || text === '\u2014 No response yet \u2014') return;
            navigator.clipboard.writeText(text).then(() => {
                const btn = document.getElementById('copyBtn');
                btn.textContent = '\u2713 Copied';
                btn.classList.add('copied');
                setTimeout(() => { btn.textContent = '\u2398 Copy'; btn.classList.remove('copied'); }, 1500);
            });
        }

        // \u2500\u2500 DataSet / tableset table renderer \u2500\u2500
        function looksLikeDataSet(obj) {
            if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
            // Check at any depth for an array-of-objects
            function hasTableAnywhere(o, depth) {
                if (depth > 5) return false;
                for (const v of Object.values(o)) {
                    if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'object') return true;
                    if (v && typeof v === 'object' && !Array.isArray(v) && hasTableAnywhere(v, depth + 1)) return true;
                }
                return false;
            }
            return hasTableAnywhere(obj, 0);
        }

        // Recursively find all array-of-objects, using dot-path keys (e.g. "ds.Parts")
        function extractTables(obj, prefix, depth) {
            if (depth === undefined) depth = 0;
            if (prefix === undefined) prefix = '';
            if (depth > 5) return {};
            const tables = {};
            for (const [k, v] of Object.entries(obj)) {
                const key = prefix ? prefix + '.' + k : k;
                if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'object') {
                    tables[key] = v;
                } else if (v && typeof v === 'object' && !Array.isArray(v)) {
                    Object.assign(tables, extractTables(v, key, depth + 1));
                }
            }
            return tables;
        }

        // Toggle the rendered-grid area vs. its empty placeholder.
        function setGridVisible(show) {
            document.getElementById('datasetWrap').style.display = show ? '' : 'none';
            document.getElementById('datasetEmpty').style.display = show ? 'none' : '';
        }

        let activeDatasetTab = null;
        function renderDatasetTables(obj) {
            const wrap = document.getElementById('datasetWrap');
            const tables = extractTables(obj);
            const keys = Object.keys(tables);
            if (keys.length === 0) { setGridVisible(false); return; }
            setGridVisible(true);
            activeDatasetTab = activeDatasetTab && tables[activeDatasetTab] ? activeDatasetTab : keys[0];

            const tabHtml = keys.map(k =>
                \`<button class="dataset-tab\${k === activeDatasetTab ? ' active' : ''}" onclick="switchDatasetTab('\${k}')">\${k} <span style="opacity:.55;font-weight:400;">(\${tables[k].length})</span></button>\`
            ).join('');

            const rows = tables[activeDatasetTab];
            const cols = rows.length > 0 ? Object.keys(rows[0]) : [];
            const colHeaders = cols.map(c => \`<th>\${c}</th>\`).join('');
            const bodyRows = rows.map(r =>
                \`<tr>\${cols.map(c => {
                    const val = r[c];
                    const display = val === null || val === undefined ? '<span style="opacity:.4">null</span>'
                        : typeof val === 'object' ? JSON.stringify(val)
                        : String(val);
                    return \`<td title="\${String(val ?? '').replace(/"/g,'&quot;')}">\${display}</td>\`;
                }).join('')}</tr>\`
            ).join('');

            wrap.innerHTML = \`
                <div class="dataset-tabs">\${tabHtml}</div>
                <div class="dataset-table-container">
                    \${cols.length > 0
                        ? \`<table class="dataset-table"><thead><tr>\${colHeaders}</tr></thead><tbody>\${bodyRows}</tbody></table>\`
                        : '<div class="dataset-empty">No rows</div>'}
                </div>\`;
        }

        function switchDatasetTab(key) {
            activeDatasetTab = key;
            try {
                const obj = JSON.parse(document.getElementById('response').textContent);
                renderDatasetTables(obj);
            } catch(e) {}
        }

        function doExecute() {
            const textarea = document.getElementById('payload');
            let payload;
            try {
                payload = JSON.parse(textarea.value);
            } catch(e) {
                document.getElementById('response').textContent = 'Invalid JSON: ' + e.message;
                document.getElementById('response').className = 'error';
                return;
            }
            const selectEl = document.getElementById('companySelect');
            const company = selectEl ? selectEl.value : '';
            vscode.postMessage({ command: 'execute', payload, company });
        }

        window.addEventListener('message', (event) => {
            const msg = event.data;
            const btn = document.getElementById('executeBtn');
            const spinner = document.getElementById('spinner');
            const response = document.getElementById('response');
            const datasetWrap = document.getElementById('datasetWrap');

            if (msg.command === 'executing') {
                btn.disabled = true;
                spinner.className = 'spinner active';
                response.textContent = '\u23F3 Executing...';
                response.className = '';
                setGridVisible(false);
            }
            if (msg.command === 'result') {
                btn.disabled = false;
                spinner.className = 'spinner';
                response.textContent = msg.data;
                response.className = msg.success ? 'success' : 'error';
                // Try to parse and render as DataSet table
                if (msg.success) {
                    try {
                        const parsed = JSON.parse(msg.data);
                        activeDatasetTab = null;
                        if (looksLikeDataSet(parsed)) {
                            renderDatasetTables(parsed);
                        } else {
                            setGridVisible(false);
                        }
                    } catch(e) {
                        setGridVisible(false);
                    }
                } else {
                    setGridVisible(false);
                }
            }
            if (msg.command === 'sigSaving') {
                setSigStatus('Saving to Epicor\u2026', 'saving');
            }
            if (msg.command === 'sigSaved') {
                document.getElementById('saveBtn').disabled = false;
                reqSigs  = (msg.signatures || []).filter(s => !s.Response);
                respSigs = (msg.signatures || []).filter(s =>  s.Response);
                renderSigRows();
                setSigStatus('\u2713 Saved to Epicor', 'ok');
            }
            if (msg.command === 'sigError') {
                document.getElementById('saveBtn').disabled = false;
                setSigStatus('\u2717 ' + (msg.error || 'Save failed'), 'err');
            }
        });
    </script>
</body>
</html>`}getEmptyHtml(){return`<!DOCTYPE html>
<html>
<head>
<style>
    body {
        font-family: var(--vscode-font-family);
        font-size: var(--vscode-font-size);
        color: var(--vscode-descriptionForeground);
        background: var(--vscode-editor-background);
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100vh;
        margin: 0;
        text-align: center;
        padding: 16px;
    }
    .hint { max-width: 340px; line-height: 1.5; }
    .hint .cta { color: var(--vscode-foreground); font-weight: 600; margin-bottom: 4px; }
</style>
</head>
<body>
    <div class="hint">
        <div class="cta">No function loaded</div>
        Right-click a function in the EFx Libraries tree and choose
        <em>Execute Function</em> to run it here.
    </div>
</body>
</html>`}};xt.ExecuteViewProvider=ji});var Vc=se((cw,Hc)=>{"use strict";function Zm(t){let e=0,n=()=>{for(;/\s/.test(t[e]||"");)e++},r=()=>{throw new Error(`Not valid JSON near position ${e}`)},o=()=>{let a=e;for(e++;e<t.length&&t[e]!=='"';e++)t[e]==="\\"&&e++;return t[e]!=='"'&&r(),e++,JSON.parse(t.slice(a,e))},i=()=>{n();let a=e,c=t[e];if(c==="{"){let p=new Map;for(e++,n();t[e]!=="}";){t[e]!=='"'&&r();let y=o();n(),t[e++]!==":"&&r(),p.set(y,i()),n(),t[e]===","?(e++,n()):t[e]!=="}"&&r()}return e++,{start:a,end:e,type:"object",props:p}}if(c==="["){let p=[];for(e++,n();t[e]!=="]";)p.push(i()),n(),t[e]===","?(e++,n()):t[e]!=="]"&&r();return e++,{start:a,end:e,type:"array",items:p}}if(c==='"'){let p=o();return{start:a,end:e,type:"string",value:p}}for(;e<t.length&&!/[\s,\]}]/.test(t[e]);)e++;e===a&&r();let l=t.slice(a,e),u=JSON.parse(l);return{start:a,end:e,type:u===null?"null":typeof u,value:u,raw:l}},s=i();return n(),e!==t.length&&r(),s}function eh(t,e){for(let n of e){if(!t)return;t=t.type==="object"?t.props.get(String(n)):t.type==="array"?t.items[Number(n)]:void 0}return t}function th(t,e){let n=t;for(let r of[...e].sort((o,i)=>i.start-o.start))n=n.slice(0,r.start)+r.text+n.slice(r.end);return n}Hc.exports={locate:Zm,at:eh,splice:th}});var zi=se((lw,Xc)=>{"use strict";var{parseDirective:nh,directiveToCanonicalText:rh,looksLikeFlowXaml:oh}=Lt(),{formatBpmBodyXaml:ih,directiveTypeLabel:sh}=zt();function Vi(t){if(t&&typeof t=="object")return t;if(typeof t!="string")return null;let e=t.trim();if(!e.startsWith("{"))return null;try{return JSON.parse(e)}catch{return null}}function Tr(t){if(!t||!String(t).trim())return"empty";let e=Vi(t);return e&&(e.Nodes||e.Links||e.Version!==void 0)?"json":oh(t)?"xaml":"other"}function Co(t){if(Array.isArray(t))return t.map(Co);if(t&&typeof t=="object"){if(Array.isArray(t.$values))return t.$values.map(Co);let e={};for(let n of Object.keys(t))e[n]=Co(t[n]);return e}return t}function Do(t){if(!t)return"";let e=String(t).split(",")[0];return e.slice(e.lastIndexOf(".")+1)}function Hi(t){return Array.isArray(t)?t.map(Hi):t&&typeof t=="object"?Object.keys(t).sort().reduce((e,n)=>(e[n]=Hi(t[n]),e),{}):t}var ln=t=>t&&typeof t=="object"?JSON.stringify(Hi(t)):String(t),ah=new Set(["$type","Id","Code","VisualProperties","ValidationState"]);function Wi(t,e){let n=[];if(!t||typeof t!="object")return n;for(let r of Object.keys(t).sort()){if(ah.has(r)||r.startsWith("_"))continue;let o=t[r];o==null||o===""||n.push(e+r+" = "+ln(o))}return n}function zc(t,e){return String(t).replace(/\r\n/g,`
`).split(`
`).map(n=>e+"| "+n)}function Yc(t){let e=Vi(t);if(!e)return null;let n=Co(e),r=Array.isArray(n.Nodes)?n.Nodes:[],o=n.Links||n,i=o.NextNodes||{},s=o.TrueNodes||{},a=o.FalseNodes||{},c=new Map(r.map(E=>[String(E.Id),E])),l=[],u=new Set,p=E=>{E!=null&&(E=String(E),!(u.has(E)||!c.has(E))&&(u.add(E),l.push(E),p(i[E]),p(s[E]),p(a[E])))};p(o.StartNodeId);for(let E of r)u.has(String(E.Id))||(u.add(String(E.Id)),l.push(String(E.Id)));let y=new Map(l.map((E,S)=>[E,S+1])),A=E=>E==null?"(end)":"["+(y.get(String(E))??"?")+"]",C=[],B=[],P=[],q={nodes:[],edges:[]};if(n.AdditionalUsings&&C.push("Usings = "+ln(n.AdditionalUsings)),n.AdditionalReferences&&(!Array.isArray(n.AdditionalReferences)||n.AdditionalReferences.length)&&C.push("References = "+ln(n.AdditionalReferences)),Array.isArray(n.Variables)&&n.Variables.length)for(let E of n.Variables)C.push("Variable "+(E.Name||"?")+" : "+ln(E.TypeData||E.Type||""));return C.length&&C.push(""),n.VisualProperties&&P.push("(directive) "+ln(n.VisualProperties)),l.forEach((E,S)=>{let N=c.get(E),U=S+1,z=Do(N.$type),f=z==="DirectiveCondition"||!!N.Condition,w=f?"Condition":Do(N.Action&&N.Action.$type)||z||"(unknown)",x="["+U+"] "+(f?"Condition":"Step")+": "+w+(N.DisplayName?'  "'+N.DisplayName+'"':""),I=C.length;if(C.push(x),f)(N.Condition&&N.Condition.Items||[]).forEach((V,j)=>{let W=V.Condition||{};C.push("    Condition "+(j+1)+": "+(j>0&&V.Operator!=null?V.Operator+" ":"")+Do(W.$type)),C.push(...Wi(W,"        ")),W.Code&&(C.push(...zc(W.Code,"        ")),B.push("// ["+U+"] condition "+(j+1)+" "+Do(W.$type),String(W.Code),""))}),C.push(...Wi(N.Condition,"    ").filter(V=>!V.trim().startsWith("Items ="))),C.push("    True -> "+A(s[E])),C.push("    False -> "+A(a[E]));else{let O=N.Action||{};C.push(...Wi(O,"    ")),O.Code&&(C.push("    Code:",...zc(O.Code,"      ")),B.push("// ["+U+"] "+w+(N.DisplayName?' "'+N.DisplayName+'"':""),String(O.Code),"")),C.push("    -> "+A(i[E]))}let L=N.VisualProperties||{};q.nodes.push({n:U,kind:f?"condition":"step",widget:w,label:N.DisplayName||"",x:+L.ElementX||0,y:+L.ElementY||0,sig:C.slice(I+1).filter(O=>!/^\s*(True |False )?-> /.test(O)).join(`
`)}),f?(q.edges.push({from:U,to:y.get(String(s[E]))||null,label:"True"}),q.edges.push({from:U,to:y.get(String(a[E]))||null,label:"False"})):i[E]!=null&&q.edges.push({from:U,to:y.get(String(i[E]))||null,label:""}),C.push(""),P.push("["+U+"] "+w+"  "+ln(L))}),{text:C.join(`
`),code:B.join(`
`),layout:P.join(`
`),graph:q}}function ch(t){let e=rh(t);if(e==null)return{text:ih(t),code:"",layout:"",graph:null};let n=[],r=[],o={nodes:[],edges:[]};try{let i=nh(t),s=new Map((i?.nodes||[]).map((a,c)=>[a.id,c+1]));for(let a of i?.edges||[])s.has(a.from)&&o.edges.push({from:s.get(a.from),to:a.to==null?null:s.get(a.to)||null,label:a.label||""});(i?.nodes||[]).forEach((a,c)=>{let l=a.widget||{},u=c+1,{attrs:p,...y}=l,A={};for(let C of Object.keys(p||{}).sort())!C.startsWith("x:")&&!C.startsWith("xmlns")&&C!=="Id"&&C!=="ValidationState"&&(A[C]=p[C]);o.nodes.push({n:u,kind:a.type==="condition"?"condition":"step",widget:a.type==="condition"?"Condition":l.localName||a.type,label:a._el&&a._el.getAttribute&&a._el.getAttribute("DisplayName")||"",x:+a.x||0,y:+a.y||0,sig:ln({...y,attrs:A})}),l.code!=null&&n.push("// ["+u+"] "+(l.localName||""),String(l.code),""),(l.conditions||[]).forEach((C,B)=>{C.attrs&&C.attrs.Code&&n.push("// ["+u+"] condition "+(B+1)+" "+C.localName,String(C.attrs.Code),"")}),r.push("["+u+"] "+(l.localName||a.type)+"  x="+a.x+" y="+a.y)})}catch{}return{text:e,code:n.join(`
`),layout:r.join(`
`),graph:o}}function Jc(t){let e=Tr(t);return e==="empty"?{format:e,text:"",code:"",layout:"",graph:null}:e==="json"?{format:e,...Yc(t)||{text:String(t),code:"",layout:"",graph:null}}:e==="xaml"?{format:e,...ch(t)}:{format:e,text:String(t),code:"",layout:"",graph:null}}function So(t){return[t.Source||"BO",t.BpMethodCode,t.DirectiveType,t.Name].join("|")}function Kc(t,e){let n=t._canon||Jc(t.Body||"");return{key:So(t),Source:t.Source||"BO",BpMethodCode:t.BpMethodCode,DirectiveID:t.DirectiveID||"",Name:t.Name||"",DirectiveType:t.DirectiveType,IsEnabled:t.IsEnabled,Order:t.Order??t.Sequence??"",DirectiveGroup:t.DirectiveGroup||"",MethodDisabled:!!(e&&e.Disabled),format:n.format,origFormat:t._origFormat||n.format,normalized:!!t._normalized,text:n.text,code:n.code,layout:n.layout,graph:n.graph||null}}var lh=[["Widgets","text"],["Code","code"]],dh=["DirectiveType","IsEnabled","Order","DirectiveGroup","MethodDisabled"];function Gc(t,e){let n={},r=!1;for(let[o,i]of lh){let s=(t[i]||"")===(e[i]||"");s||(r=!0),n[o]={same:s}}for(let o of dh){let i=String(t[o]??""),s=String(e[o]??""),a=i===s;a||(r=!0),n[o]={a:i,b:s,same:a}}return n.Layout={same:(t.layout||"")===(e.layout||""),infoOnly:!0},n.Format={a:t.origFormat,b:e.origFormat,same:t.origFormat===e.origFormat,infoOnly:!0},n.hasDiff=r,n}function uh(t,e,n,r){let o=E=>(E.Source||"BO")+"|"+E.BpMethodCode,i=new Map(t.map(E=>[o(E),E])),s=new Map(n.map(E=>[o(E),E])),a=new Map,c=new Map;for(let E of e){let S=Kc(E,i.get((E.Source||"BO")+"|"+E.BpMethodCode));a.set(S.key,S)}for(let E of r){let S=Kc(E,s.get((E.Source||"BO")+"|"+E.BpMethodCode));c.set(S.key,S)}let l=[],u=[...new Set([...a.keys(),...c.keys()])].sort();for(let E of u){let S=a.get(E)||null,N=c.get(E)||null;if(S&&N){let U=Gc(S,N);l.push({key:E,status:U.hasDiff?"diff":"match",a:S,b:N,fields:U,layoutDiff:!U.Layout.same})}else l.push({key:E,status:S?"only-a":"only-b",a:S,b:N,fields:null,layoutDiff:!1})}let p=l.filter(E=>E.status==="only-a"&&E.a.DirectiveID),y=l.filter(E=>E.status==="only-b"&&E.b.DirectiveID),A=new Set;for(let E of p){let S=y.find(N=>!A.has(N)&&N.b.DirectiveID===E.a.DirectiveID&&N.b.BpMethodCode===E.a.BpMethodCode&&N.b.Source===E.a.Source);S&&(A.add(S),E.b=S.b,E.status="renamed",E.fields=Gc(E.a,E.b),E.layoutDiff=!E.fields.Layout.same,E.renamedTo=S.b.Name)}let C=l.filter(E=>!A.has(E)),B=new Map;for(let E of C){let S=E.a||E.b,N=i.get(S.Source+"|"+S.BpMethodCode)||s.get(S.Source+"|"+S.BpMethodCode)||{},U=N.SystemCode||String(S.BpMethodCode).split(".")[0]||"Erp",z=N.BusinessObject||String(S.BpMethodCode).split(".").slice(-2,-1)[0]||S.BpMethodCode,f=S.Source+":"+U+":"+z;B.has(f)||B.set(f,{svcKey:f,source:S.Source,systemCode:U,businessObject:z,methods:new Map});let w=B.get(f);w.methods.has(S.BpMethodCode)||w.methods.set(S.BpMethodCode,{methodCode:S.BpMethodCode,methodName:N.Name||String(S.BpMethodCode).split(".").pop(),inA:i.has(S.Source+"|"+S.BpMethodCode),inB:s.has(S.Source+"|"+S.BpMethodCode),dirs:[]}),w.methods.get(S.BpMethodCode).dirs.push({...E,typeLabel:sh(S.Source,S.DirectiveType)})}let P={match:0,diff:0,"only-a":0,"only-b":0,renamed:0};for(let E of C)P[E.status]++;let q=[...B.values()].map(E=>{let S=[...E.methods.values()].map(z=>(z.dirs.sort((f,w)=>(f.a||f.b).DirectiveType-(w.a||w.b).DirectiveType||String((f.a||f.b).Order).localeCompare(String((w.a||w.b).Order))||(f.a||f.b).Name.localeCompare((w.a||w.b).Name)),z.status=z.dirs.some(f=>f.status!=="match")?"diff":"match",z)).sort((z,f)=>z.methodName.localeCompare(f.methodName)),N=S.reduce((z,f)=>z+f.dirs.filter(w=>w.status!=="match").length,0),U=S.reduce((z,f)=>z+f.dirs.length,0);return{svcKey:E.svcKey,source:E.source,systemCode:E.systemCode,businessObject:E.businessObject,status:N?"diff":"match",diffCount:N,dirCount:U,methods:S}}).sort((E,S)=>(E.status===S.status?0:E.status==="diff"?-1:1)||E.businessObject.localeCompare(S.businessObject));return{services:q,counts:P,total:C.length,serviceTotal:q.length}}function ph(t,e){let n=new Map(t.map(o=>[So(o),o])),r=[];for(let o of e){let i=n.get(So(o));if(!i)continue;let s=Tr(i.Body),a=Tr(o.Body);s!==a&&s!=="empty"&&a!=="empty"&&r.push({a:i,b:o})}return r}function fh(t){let e=Tr(t);if(e==="empty")return"";if(e==="json")return JSON.stringify(Vi(t),null,2);let n=String(t).match(/<[^>]+>|[^<]+/g)||[],r=[],o=0,i=()=>"  ".repeat(Math.max(0,o));for(let s of n){if(!s.trim())continue;if(!s.startsWith("<")){r.push(i()+s.trim());continue}let a=s.startsWith("</"),c=s.endsWith("/>")||s.startsWith("<?")||s.startsWith("<!");if(a&&o--,s.length>120&&!a){let l=s.split(/\s+(?=[\w:.]+=")/);r.push(i()+l[0]);for(let u of l.slice(1))r.push(i()+"    "+u)}else r.push(i()+s);!a&&!c&&o++}return r.join(`
`)}Xc.exports={bodyFormat:Tr,canonicalizeBody:Jc,jsonToCanonical:Yc,buildBpmCompare:uh,mixedFormatPairs:ph,directiveKey:So,prettyBody:fh}});var $r=se((dw,ul)=>{"use strict";var mh=require("crypto"),zn=Lt(),{locate:nl,at:je,splice:rl}=Vc();function pn(t){let e=String(t||"").trim();if(!e.startsWith("{"))return null;let n;try{n=JSON.parse(e)}catch{return null}return n&&(n.Nodes!==void 0||n.Links!==void 0||n.Version!==void 0)?n:null}function un(t){return Array.isArray(t)?t.map(un):t&&typeof t=="object"?Array.isArray(t.$values)?t.$values.map(un):Object.fromEntries(Object.entries(t).map(([e,n])=>[e,un(n)])):t}var Vn=t=>String(t||"").split(",")[0].split(".").pop().trim(),hh={CustomCodeAction:"Execute Custom Code",CustomCodeCondition:"C# Condition",FieldCondition:"Field Condition",RaiseExceptionAction:"Raise Exception",ShowMessageAction:"Show Message",LogMessageAction:"Log Message",SetDataFieldAction:"Set Data Field",SendEmailAction:"Send E-mail",CallMethodAction:"Invoke BO Method",CompleteMethodCallAction:"Complete Method Call",EnablePostDirectiveAction:"Enable Post Directive",EnableDirectivesAction:"Enable Post Directive",InvokeFunctionAction:"Invoke Function",InvokeExternalMethodAction:"Invoke External Method",AttachDataTagAction:"Attach Data Tag",RemoveDataTagAction:"Remove Data Tag",AttachHoldAction:"Attach Hold",RemoveHoldsAction:"Remove Holds",ActivityTrackingAction:"Activity Tracking"},Ki=t=>hh[t]||t;function ol(t){let e=Array.isArray(t.Nodes)?t.Nodes:[],n=t.Links||t,r=e.filter(s=>s&&s.Id!=null).map(s=>String(s.Id)),o=[],i=n.StartNodeId!=null?[String(n.StartNodeId)]:[];for(;i.length;){let s=i.pop();if(!(o.includes(s)||!r.includes(s))){o.push(s);for(let a of["FalseNodes","TrueNodes","NextNodes"]){let c=n[a]&&n[a][s];c!=null&&i.push(String(c))}}}for(let s of r)o.includes(s)||o.push(s);return o}var gh=t=>t.type==="step";function il(t){let e=un(t),n=new Map((e.Nodes||[]).map(o=>[String(o.Id),o])),r=[];for(let o of ol(e)){let i=n.get(o),s=String(i.DisplayName||"").trim(),a=c=>s?`${c} "${s}"`:c;if(i.Action&&typeof i.Action.Code=="string"){let c=Vn(i.Action.$type);r.push({id:o,type:"step",label:a(Ki(c)),localName:c,code:i.Action.Code.replace(/\r\n/g,`
`)})}(i.Condition&&i.Condition.Items||[]).forEach((c,l)=>{let u=c&&c.Condition;if(!u||typeof u.Code!="string")return;let p=Vn(u.$type);r.push({id:`${o}-c${l+1}`,type:"condition",label:a(`${Ki(p)} ${l+1}`),localName:p,code:u.Code.replace(/\r\n/g,`
`)})})}return r}function sl(t){let e=je(t,["Nodes"]),n=e&&(e.type==="array"?e:je(e,["$values"]));if(!n||n.type!=="array")throw new Error("No Nodes in the directive model");return n.items}var al=t=>t?t.type==="array"?t.items:(je(t,["$values"])||{items:[]}).items||[]:[],cl=t=>{let e=je(t,["Id"]);return e&&e.value!=null?String(e.value):null};function yh(t,e,n){let r=String(e).match(/^(.+)-c([1-9]\d*)$/),o=nl(t),i=u=>sl(o).find(p=>cl(p)===u),s=i(r?r[1]:String(e));if(!s)throw new Error(`Widget "${e}" not found in the flow`);let a=r?je(al(je(s,["Condition","Items"]))[Number(r[2])-1],["Condition","Code"]):je(s,["Action","Code"]);if(!a||a.type!=="string")throw new Error(`Widget "${e}" has no custom code`);let c=String(n).replace(/\r\n/g,`
`),l=a.value.includes(`\r
`)?c.replace(/\n/g,`\r
`):c;return rl(t,[{start:a.start,end:a.end,text:JSON.stringify(l)}])}function ll(t){let e=mh.createHash("sha256").update(String(t||"")).digest("hex").slice(0,16),n=pn(t);if(n){let o=(un(n).Nodes||[]).length;if(!o)return null;let i=il(n),s=zi().jsonToCanonical(n);return{nodeCount:o,codeNodes:i,onlyCustomCode:o===1&&i.length===1,text:s?s.text:"",version:e}}let r=zn.summarizeFlow(t);return r?{...r,text:zn.directiveToCanonicalText(t)||"",version:e}:null}function bh(t,e,n){return pn(t)?yh(t,e,n):zn.setNodeCode(t,e,n)}function wh(t){let e=pn(t);return e&&il(e).find(gh)||null}var dl="choice:And|Or",vh="choice:EqualsTo|NotEqualsTo|MoreThen|LessThen|MoreThenOrEquals|LessThenOrEquals|BeginsWith|EndsWith|Contains|Matches",Qc=["Field","Field/TableName","Field/ColumnName","Expression","Expression/Text","Value","VariableName"],Gi=["LibraryID","FunctionID","LibraryId","FunctionId"];function Eh(t){let e=[],n=/^Invoke(EpicorFunctionAction2?|FunctionAction)$/.test(Vn((je(t,["Action","$type"])||{}).value)),r=(s,a,c)=>{for(let l of c){let u=[...s,...l.split("/")],p=je(t,u);if(!p||!["string","boolean","number"].includes(p.type))continue;let y=u[u.length-1];if(Gi.includes(y)&&!(n&&p.type==="string"))continue;let A=p.type==="boolean"?"bool":p.type==="number"?"number":"text";A==="text"&&(y==="Operator"&&["And","Or"].includes(p.value)?A=dl:/^(Message|Text|MessageText|StructuredText|Expression|Body|\$value|\d+)$/.test(y)&&(A="multiline"));let C=/^(\$value|\d+)$/.test(y)?"Text":l==="Expression/Text"?"Expression":y;e.push({key:u.join("/"),section:a,label:C,value:String(p.value),type:A,target:p})}},o=(s,a)=>{let c=je(t,[...s,a]);if(!c)return[];let l=c.type==="array"?[...s,a]:[...s,a,"$values"];return al(c).map((u,p)=>({item:u,path:[...l,String(p)],n:p+1}))};r([],"Widget",["DisplayName","Description"]);let i=je(t,["Action"]);if(i&&i.type==="object"&&(je(i,["Code"])||{}).type!=="string"){r(["Action"],"Action",[...Qc,...Gi]),r(["Action"],"Message",["Title","Message","MessageText","Message/Text","Text","StructuredText","StructuredText/Text","Subject","Body"]);for(let s of["StructuredText","Message"])for(let{item:a,path:c,n:l}of o(["Action",s],"Items"))a.type==="string"?r(c.slice(0,-1),`Message ${l}`,[c[c.length-1]]):Vn((je(a,["$type"])||{}).value)==="String"&&r(c,`Message ${l}`,["$value"]);for(let s of["InputParameters","OutputParameters","Parameters","ParameterBindings","Bindings"])for(let{item:a,path:c}of o(["Action"],s)){let l=(je(a,["ParameterName"])||{}).value||"";r(c,`${s} ${l}`.trim(),["VariableName","Value","Expression","Expression/Text","BindingTarget/VariableName","BindingTarget/Value","BindingTarget/Expression","BindingTarget/Expression/Text"])}}for(let{item:s,path:a,n:c}of o(["Condition"],"Items")){let l=je(s,["Condition"]),u=`Condition ${c} ${Vn((je(l,["$type"])||{}).value)}`;c>1&&r(a,u,["Operator"]),r(a,u,["Negate"]),(je(l,["Code"])||{}).type!=="string"&&r([...a,"Condition"],u,[...Qc,"Operator","Filter","Negate","TableName","ColumnName","CompareValue","CaseSensitive"])}return e}var ko={ShowMessageAction:{Message:"multiline",Title:"text"},LogMessageAction:{Message:"multiline",Severity:"text"},RaiseExceptionAction:{Message:"multiline"},SetDataFieldAction:Object.fromEntries(["TableName","FieldName","NewValue","Value","SetValueType","ValueType"].map(t=>[t,"text"])),EnableDirectivesAction:{DirectiveName:"text",GroupName:"text",DirectiveGroup:"text"},EnablePostDirectiveAction:{DirectiveName:"text",GroupName:"text",DirectiveGroup:"text"},CallMethodAction:{SvcCode:"text",MethodCode:"text",BOName:"text",MethodName:"text"},CompleteMethodCallAction:{SvcCode:"text",MethodCode:"text",BOName:"text",MethodName:"text"},SendEmailAction:{To:"text",CC:"text",From:"text",Subject:"text",Body:"multiline"},ActivityTrackingAction:{Description:"text",Status:"text"},AttachDataTagAction:{TagID:"text",DataTagID:"text"},RemoveDataTagAction:{TagID:"text",DataTagID:"text"},InvokeExternalMethodAction:{AssemblyName:"text",TypeName:"text",MethodName:"text"},FieldChangedCondition:{FromValue:"text",ToValue:"text"}};for(let t of["InvokeEpicorFunctionAction","InvokeEpicorFunctionAction2","InvokeFunctionAction"])ko[t]=Object.fromEntries([...Gi,"FunctionCode","LibraryCode"].map(e=>[e,"text"]));for(let t of["FieldCondition","CallContextFieldCondition"])ko[t]={Operator:vh,...Object.fromEntries(["Filter","LeftValue","Left","FieldName","RightValue","Right","CompareValue"].map(e=>[e,"text"]))};for(let t of["BpmDataFormAction","BpmDataFormAction2"])ko[t]={ShowAlways:"bool",...Object.fromEntries(["FormId","Company","CustomizationId","CustomizationKey1","CustomizationKey3","CustomizationTypeCode"].map(e=>[e,"text"]))};var xh=["SetBpmDataFieldAction","SetDataFieldAction","FieldCondition","FieldChangedCondition","CallContextFieldCondition"],dn=(t,e)=>{let n=[];for(let r=t&&t.firstChild;r;r=r.nextSibling)r.nodeType===1&&(!e||r.localName===e)&&n.push(r);return n},tt=(t,e)=>dn(t,e)[0]||null;function Dh(t){let e=[],n=(i,s,a,c,l,u)=>{i&&i.hasAttribute(s)&&e.push({key:a,section:c,label:l,value:i.getAttribute(s),type:u,set:p=>i.setAttribute(s,p)})},r=(i,s,a)=>{let c=i.localName;for(let[u,p]of Object.entries(ko[c]||{}))n(i,u,`${s}.${u}`,a,u,p);if(!xh.includes(c))return;n(tt(tt(i,`${c}.Expression`),"ExpressionDefinition"),"Text",`${s}.expression`,a,"Expression","multiline");let l=tt(tt(i,`${c}.Field`),"ColumnInfo");n(l,"TableName",`${s}.field.TableName`,a,"Table","text"),n(l,"ColumnName",`${s}.field.ColumnName`,a,"Column","text")},o=t.localName;if(r(t,"widget","Properties"),/^InvokeEpicorFunctionAction2?$/.test(o))for(let i of["InputParameters","OutputParameters"]){let s=tt(t,`${o}.${i}`);dn(tt(s,"Array")||s,"ParameterBinding2").forEach((a,c)=>n(tt(tt(a,"ParameterBinding2.BindingTarget"),"VariableBindingTarget"),"VariableName",`${i}.${c}.variable`,i,a.getAttribute("ParameterName")||"Variable","text"))}else if(o==="ConditionBlock")dn(tt(t,"ConditionBlock.Items")||t,"ConditionBlockItem").forEach((i,s)=>{let a=dn(tt(i,"ConditionBlockItem.Condition"))[0];if(!a)return;let c=`Condition ${s+1} ${a.localName}`;s>0&&n(i,"Operator",`condition.${s}.join`,c,"Join operator",dl),r(a,`condition.${s}`,c),a.localName==="CustomCodeCondition"&&n(a,"Code",`condition.${s}.Code`,c,"Code","multiline")});else if(["ShowMessageAction","RaiseExceptionAction","LogMessageAction"].includes(o)){let i=tt(tt(tt(t,`${o}.StructuredText`),"StructuredMessage"),"StructuredMessage.Items")||t;dn(i,"String").forEach((s,a)=>{s.childNodes.length>1||s.firstChild&&s.firstChild.nodeType!==3||e.push({key:`message.${a}`,section:"Message",label:`Text ${a+1}`,value:s.textContent,type:"multiline",set:c=>{s.textContent=c}})})}return e}function Ao(t){let e=pn(t);if(e){let o=nl(t),i=un(e),s=new Map(sl(o).map(u=>[cl(u),u])),a=new Map((i.Nodes||[]).map(u=>[String(u.Id),u])),c=[];return{nodes:ol(i).map(u=>{let p=a.get(u),y=p.Condition?"condition":Vn(p.Action&&p.Action.$type)||"Step",A=Eh(s.get(u)).map(C=>({...C,set:B=>c.push({start:C.target.start,end:C.target.end,text:C.type==="bool"?B.toLowerCase():C.type==="number"?String(Number(B)):JSON.stringify(B)})}));return{id:u,label:String(p.DisplayName||"").trim()||(y==="condition"?"Condition":Ki(y)),kind:y,fields:A}}),save:()=>rl(t,c)}}let n=zn.parseDirective(t);if(!n||!n.nodes.length)throw new Error("This flow can't be read");return{nodes:n.nodes.map(o=>{let i=o.type==="condition"?"DirectiveCondition.Condition":"DirectiveStep.Action",s=dn(tt(o._el,i))[0]||dn(o._el).find(a=>!a.localName.includes(".")&&a.localName!=="VisualPropertiesStorage");return{id:o.id,label:o.widget&&o.widget.label||o.type,kind:s?s.localName:o.type,fields:s?Dh(s):[]}}),save:()=>zn.serialize(n.doc)}}function Ch(t){let e;try{e=Ao(t)}catch{return null}return e.nodes.filter(n=>n.fields.length).map(n=>({node:n.id,label:n.label,kind:n.kind,fields:n.fields.map(({key:r,label:o,value:i,type:s,section:a})=>({key:r,section:a,label:o,value:i,type:s}))}))}var Zc=t=>String(t).replace(/\r\n/g,`
`);function Sh(t,e){return/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(e)?!1:t==="bool"?/^(true|false)$/i.test(e):t==="number"?e.trim()!==""&&Number.isFinite(Number(e)):t.startsWith("choice:")?t.slice(7).split("|").includes(e):!0}var el=(t,e,n)=>t==="bool"?e.toLowerCase()===n.toLowerCase():t==="number"?Number(e)===Number(n):Zc(e)===Zc(n);function tl(t,e){let n=ll(t),r=pn(t)?JSON.stringify(un(pn(t)).Links||null):JSON.stringify(zn.parseDirective(t).edges),o=Ao(t).nodes.flatMap(i=>i.fields.map(s=>[i.id,s.key,e.has(`${i.id}
${s.key}`)?null:s.value]));return JSON.stringify([n.nodeCount,n.codeNodes.map(i=>[i.id,i.code]),r,o])}function Ah(t,e){if(!Array.isArray(e)||!e.length)throw new Error("No edits given");let n=Ao(t),r=new Map;for(let a of e){let c=String(a.node),l=String(a.key),u=String(a.value),p=(n.nodes.find(y=>y.id===c)||{fields:[]}).fields.find(y=>y.key===l);if(!p)throw new Error(`No setting "${l}" on widget "${c}". get_flow lists what can be edited`);if(r.has(`${c}
${l}`))throw new Error(`"${l}" on widget "${c}" is listed twice`);if(!Sh(p.type,u))throw new Error(`"${u}" isn't a valid ${p.type.replace("choice:","choice of ")} for "${l}"`);if(el(p.type,u,p.value))throw new Error(`"${l}" on widget "${c}" already has that value`);p.set(u),r.set(`${c}
${l}`,{id:c,key:l,v:u,type:p.type})}let o=n.save(),i=new Set(r.keys());if(tl(t,i)!==tl(o,i))throw new Error("That edit would change more of the flow than the settings listed, so it was dropped");let s=Ao(o);for(let a of r.values()){let c=(s.nodes.find(l=>l.id===a.id)||{fields:[]}).fields.find(l=>l.key===a.key);if(!c||!el(a.type,c.value,a.v))throw new Error(`"${a.key}" on widget "${a.id}" didn't take the new value`)}return o}ul.exports={model:pn,summarize:ll,setNodeCode:bh,firstCode:wh,editable:Ch,applyEdits:Ah}});var zt=se(Ne=>{"use strict";Object.defineProperty(Ne,"__esModule",{value:!0});Ne.BpmClient=void 0;var Io=Wr(),kh={PRE:1,BASE:2,POST:3};Ne.DIRECTIVE_TYPE=kh;var pl=["BO","DB","DQ"];Ne.BPM_SOURCES=pl;var Ji={BO:{1:"Pre",2:"Base",3:"Post"},DQ:{1:"Pre",2:"Base",3:"Post"},DB:{0:"InTran",1:"Standard"}};function Ih(t){let e=String(t?.Source??t?.source??"").trim().toUpperCase();return pl.includes(e)?e:"BO"}Ne.bpmSourceOf=Ih;function Th(t,e){return Ji[t||"BO"]?.[e]||`Type${e}`}Ne.directiveTypeLabel=Th;function $h(t,e){let n=Ji[t||"BO"]||{};for(let[r,o]of Object.entries(n))if(o===e)return parseInt(r,10);return parseInt(String(e).replace("Type",""),10)}Ne.directiveTypeFromLabel=$h;function Nh(t){let e=String(t||"");return e.includes("/")?"DQ":e.split(".").length===3?"DB":"BO"}Ne.inferBpmSource=Nh;function To(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/\t/g,"&#x9;").replace(/\r\n/g,"&#xA;").replace(/\n/g,"&#xA;").replace(/\r/g,"&#xA;")}function fl(t){return t.replace(/&#xA;/gi,`
`).replace(/&#xD;/gi,"\r").replace(/&#x9;/gi,"	").replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&")}Ne.xmlDecode=fl;Ne.xmlEncode=To;function Bh(t){if(!t)return{code:"",hasCustomCode:!1};let e=$r();if(e.model(t)){let c=e.firstCode(t);return c?{code:c.code,hasCustomCode:!0}:{code:"",hasCustomCode:!1}}let n=t.indexOf("CustomCodeAction");if(n<0)return{code:"",hasCustomCode:!1};let r='Code="',o=t.indexOf(r,n);if(o<0)return{code:"",hasCustomCode:!1};let i=o+r.length,s=i;for(;s<t.length&&t[s]!=='"';){if(t[s]==="&"){let c=t.indexOf(";",s);if(c<0)break;s=c+1;continue}s++}let a=t.slice(i,s);return{code:fl(a),hasCustomCode:!0}}Ne.extractBpmCode=Bh;function Lh(t,e){let n=$r();if(n.model(t)){let c=n.firstCode(t);if(!c)throw new Error("No custom-code step in this directive");return n.setNodeCode(t,c.id,e)}let r=t.indexOf("CustomCodeAction");if(r<0)throw new Error("No CustomCodeAction found in directive body");let o='Code="',i=t.indexOf(o,r);if(i<0)throw new Error("No Code= attribute found in CustomCodeAction");let s=i+o.length,a=s;for(;a<t.length&&t[a]!=='"';){if(t[a]==="&"){let c=t.indexOf(";",a);if(c<0)break;a=c+1;continue}a++}return t.slice(0,s)+To(e)+t.slice(a)}Ne.replaceBpmCode=Lh;function Oh(t){return t?String(t).replace(/></g,`>
<`):""}Ne.formatBpmBodyXaml=Oh;function ml(t){let e=t.indexOf('"returnObj"');if(e<0)return null;let n=t.indexOf("{",e);if(n<0)return null;let r=0,o=!1,i=!1;for(let s=n;s<t.length;s++){let a=t[s];if(o){i?i=!1:a==="\\"?i=!0:a==='"'&&(o=!1);continue}if(a==='"')o=!0;else if(a==="{")r++;else if(a==="}"&&--r===0)return t.slice(n,s+1)}return null}Ne.extractReturnObjRaw=ml;var Yi=class{constructor(e){this._client=e}getBpmUrl(e){return`${this._client.config.serverUrl.replace(/\/$/,"")}/api/v2/odata/${this._client.config.company}/Ice.BO.BpMethodSvc/${e}`}async request(e,n){return this._client.request(e,n)}async requestRaw(e,n){return this._client.requestRaw(e,n)}async getBpmServices(){return(await this.request(this.getBpmUrl("GetBpmDirectiveServicesTS"),{})).returnObj?.BpDirectiveService||[]}async getBpmMethodsByService(e,n,r,o="BO"){let s=(await this.request(this.getBpmUrl("GetRowsEx"),{source:o,whereClauseBpMethod:`SystemCode = '${e}' and ObjectNS = '${n}' and BusinessObject = '${r}'`,whereClauseBpDirective:"",pageSize:500,absolutePage:1})).returnObj;return{methods:s?.BpMethod||[],directives:s?.BpDirective||[]}}async getBpmMethod(e,n){try{return(await this.request(this.getBpmUrl("GetByIDBpMethod"),{source:e,bpMethodCode:n})).returnObj}catch(r){if(!/record not found/i.test(r.message))throw r;let i=(await this.request(this.getBpmUrl("GetRowsEx"),this._oneMethodQuery(e,n))).returnObj;if(!i||!(i.BpMethod||[]).length)throw r;return i}}async getBpmMethodRaw(e,n){try{let r=await this.requestRaw(this.getBpmUrl("GetByIDBpMethod"),JSON.stringify({source:e,bpMethodCode:n})),o=r.match(/"returnObj"\s*:\s*(\{.*\})\s*\}$/s);return o?o[1]:r}catch(r){if(!/record not found/i.test(r.message))throw r;let o=await this.requestRaw(this.getBpmUrl("GetRowsEx"),JSON.stringify(this._oneMethodQuery(e,n))),i=ml(o);if(!i||!/"BpMethod":\[\s*\{/.test(i))throw r;return i}}_oneMethodQuery(e,n){let r=String(n).replace(/'/g,"''");return{source:e,whereClauseBpMethod:`BpMethodCode = '${r}'`,whereClauseBpDirective:`BpMethodCode = '${r}'`,pageSize:0,absolutePage:0}}async updateBpmRaw(e){let n=`{"ds":${e}}`,r=await this.requestRaw(this.getBpmUrl("Update"),n);try{return JSON.parse(r)}catch{return{}}}async getBpmRowsBySource(e){let r=(await this.request(this.getBpmUrl("GetRowsEx"),{source:e,whereClauseBpMethod:"",whereClauseBpDirective:"",pageSize:0,absolutePage:0})).returnObj;return{methods:r?.BpMethod||[],directives:r?.BpDirective||[]}}async getKineticDirective(e){let n=await this._client.requestGet(this.getBpmUrl("GetKineticDirective")+"?directiveId="+encodeURIComponent(e)),r=n?.returnObj??n;if(typeof r=="string")try{return JSON.parse(r)}catch{return null}return r&&typeof r=="object"?r:null}async getExact(e,n){let r=Io.parse(await this.getBpmMethodRaw(e,n));return r.returnObj||r}async update(e){return((await this.updateBpmRaw(Io.stringify(e)))?.returnObj?.BpMessageSvc||[]).filter(r=>r.Severity>1).map(r=>r.Message)}async saveBody(e,n,r,o){let i=await this.getExact(e,n),s=(i.BpDirective||[]).findIndex(l=>String(l.DirectiveID).toLowerCase()===String(r).toLowerCase());if(s<0)throw new Error(`Directive ${r} not found on ${n}`);let a=i.BpDirective[s];i.BpDirective.splice(s+1,0,{...a,Body:o(String(a.Body||"")),RowMod:"U"});let c=await this.update(i);if(c.length)throw new Error(c.join("; "))}async getNewDirective(e,n,r,o){let i=await this.requestRaw(this.getBpmUrl("GetNewBpDirectiveEx"),Io.stringify({ds:e,source:n,bpMethodCode:r,directiveType:o}));return Io.parse(i)?.parameters?.ds||null}async getDirectiveGroups(e=""){return((await this.request(this.getBpmUrl("GetDirectiveGroups"),{sources:e}))?.returnObj||[]).filter(r=>typeof r=="string"&&r.trim())}async checkSnippet(e,n,r=!1){let o=await this.request(this.getBpmUrl("ValidateCustomCode"),{codeSnippetWithScope:JSON.stringify({Code:e,IsCondition:r}),functionDefinition:JSON.stringify(n),isAsync:!1}),i=o&&typeof o=="object"?[o.returnObj,o.parameters].find(a=>a&&"diagnostics"in a):null;if(!i)throw new Error("ValidateCustomCode gave no answer");let s=n.FunctionKind===3?1:0;return(i.diagnostics||[]).map(a=>{let c=a.Span&&a.Span.start;return{severity:a.Severity===0||a.Severity===1?"warning":"error",message:[a.Code,a.Message].filter(Boolean).join(": "),line:c&&c.line!=null?Math.max(1,c.line+s):a.Line??null,column:c&&c.column!=null?c.column+1:null}})}async validateCustomCode(e,n){let r=JSON.stringify({Code:e,IsCondition:!1});return(await this.request(this.getBpmUrl("ValidateCustomCode"),{codeSnippetWithScope:r,functionDefinition:JSON.stringify(n),isAsync:!1})).returnObj?.diagnostics||null}};Ne.BpmClient=Yi;function hl(t,e){let n=t.SystemCode||"Erp",r=n.charAt(0).toUpperCase()+n.slice(1).toLowerCase(),o={INPUT:0,OUTPUT:1,"INPUT-OUTPUT":2};return{FunctionKind:0,Target:{kind:0,id:t.BpMethodCode,alias:t.BpMethodCode,productCode:{value:r},name:t.BusinessObject,method:t.Name,hasRootTransaction:t.HasRootTransaction},SupportsAdvancedFeatures:!0,SupportsDbAccessInCode:0,DebugMode:t.DebugMode||!1,Arguments:(e||[]).map(i=>({Name:i.BpArgumentName,Type:i.TypeInfo,TypeName:i.Type,Direction:o[i.Direction]??2,Kind:o[i.Direction]??2})),LocalVariables:[],CustomReferences:[{Name:"Assemblies",IsStandard:!1,IsEditable:!0,References:{}},{Name:"Externals",IsStandard:!1,IsEditable:!0,References:{}},{Name:"Standard",IsStandard:!0,IsEditable:!0,References:{}}],CustomUsings:""}}Ne.buildFunctionDefinition=hl;function gl(t,e,n,r){let[o,i]=String(t).split("."),s=(r||[]).filter(a=>a.TypeInfo).map(a=>({Name:a.BpArgumentName,Type:a.TypeInfo,TypeName:"@EFTABLE@",Direction:2,Kind:3}));return!i||!s.length?null:{FunctionKind:2,Target:{kind:1,id:t,alias:`${o.toUpperCase()}.${i}`,productCode:{value:o},name:i,method:"",hasRootTransaction:!1},SupportsAdvancedFeatures:!0,SupportsDbAccessInCode:0,DebugMode:n&&n.DebugMode||!1,Arguments:s,LocalVariables:[],CustomReferences:[],EfxLibrary:null,EfxCurrentFunctionId:e}}Ne.buildDataDefinition=gl;function Fh(t,e,n){let r=e?.BpMethod?.[0];if(!r)return null;let o=e.BpArgument||[];return t==="BO"?hl(r,o):t==="DB"?gl(r.BpMethodCode,n,r,o):null}Ne.definitionFor=Fh;function _h(t,e){return`<DirectiveDefinition2 xmlns="clr-namespace:Ice.Lib.Bpm.Model;assembly=Ice.Lib.Bpm.Shared" xmlns:icbb="clr-namespace:Ice.Contracts.BO.BpMethod;assembly=Ice.Contracts.BO.BpMethod" xmlns:ilbma="clr-namespace:Ice.Lib.Bpm.Model.Actions;assembly=Ice.Lib.Bpm.Shared" xmlns:scg="clr-namespace:System.Collections.Generic;assembly=System.Private.CoreLib" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" AdditionalUsings="{x:Null}" Version="3"><DirectiveDefinition2.AdditionalReferences><scg:List x:TypeArguments="icbb:ReferencesGroup" Capacity="0" /></DirectiveDefinition2.AdditionalReferences><DirectiveDefinition2.Nodes><x:Reference>__ReferenceID0</x:Reference></DirectiveDefinition2.Nodes><DirectiveDefinition2.StartNode><DirectiveStep Next="{x:Null}" x:Name="__ReferenceID0" DisplayName="Execute Custom Code 0" Id="${To(t)}"><DirectiveStep.Action><ilbma:CustomCodeAction PrimaryTable="{x:Null}" Code="${To(e)}" ExecutionRule="OnceForAllMatching" Id="0" IsAsync="False" RecordMode="Nothing" TerminateOnError="False" ValidationState="Valid" /></DirectiveStep.Action><DirectiveStep.VisualProperties><VisualPropertiesStorage><x:Double x:Key="ElementX">230</x:Double><x:Double x:Key="ElementY">76</x:Double><TextNote Text="{x:Null}" x:Key="Note" Background="Yellow" IsExpanded="False" X="0" Y="0" /></VisualPropertiesStorage></DirectiveStep.VisualProperties></DirectiveStep></DirectiveDefinition2.StartNode><DirectiveDefinition2.Variables><scg:List x:TypeArguments="DirectiveVariable2" Capacity="0" /></DirectiveDefinition2.Variables><DirectiveDefinition2.VisualProperties><VisualPropertiesStorage><x:Int32 x:Key="Ice.UI.Bpm.Designer.Plugins.CustomCodeActionViewModelInstanceCounter">1</x:Int32><x:Boolean x:Key="ExtensionTablesAllowed">False</x:Boolean><x:Double x:Key="ElementX">10</x:Double><x:Double x:Key="ElementY">10</x:Double><TextNote Text="{x:Null}" x:Key="Note" Background="Yellow" IsExpanded="False" X="0" Y="0" /><LinkProperties x:Key="ExitLink" DestinationConnectorId="7" SourceConnectorId="10"><LinkProperties.Points><Point>130,55</Point><Point>230,121</Point></LinkProperties.Points></LinkProperties></VisualPropertiesStorage></DirectiveDefinition2.VisualProperties></DirectiveDefinition2>`}Ne.customCodeBody=_h;function Mh(t,e){let n=String(e||"").replace(/[^a-z0-9]/gi,"").toLowerCase(),r=Object.entries(Ji[t]||{}).find(([,o])=>o.toLowerCase()===n);return r?Number(r[0]):void 0}Ne.typeFromName=Mh});var bl=se(Ge=>{"use strict";var Ph=Ge&&Ge.__importStar||(function(){var t=function(e){return t=Object.getOwnPropertyNames||function(n){var r=[];for(var o in n)Object.prototype.hasOwnProperty.call(n,o)&&(r[r.length]=o);return r},t(e)};return function(e){if(e&&e.__esModule)return e;var n={};if(e!=null)for(var r=t(e),o=0;o<r.length;o++)r[o]!=="default"&&Rh(n,e,r[o]);return Uh(n,e),n}})(),Rh=Ge&&Ge.__createBinding||(Object.create?(function(t,e,n,r){r===void 0&&(r=n);var o=Object.getOwnPropertyDescriptor(e,n);(!o||("get"in o?!e.__esModule:o.writable||o.configurable))&&(o={enumerable:!0,get:function(){return e[n]}}),Object.defineProperty(t,r,o)}):(function(t,e,n,r){r===void 0&&(r=n),t[r]=e[n]})),Uh=Ge&&Ge.__setModuleDefault||(Object.create?(function(t,e){Object.defineProperty(t,"default",{enumerable:!0,value:e})}):function(t,e){t.default=e});Object.defineProperty(Ge,"__esModule",{value:!0});Ge.BpmTreeProvider=void 0;var pe=Ph(require("vscode")),Kn=zt(),yl={BO:"Method Directives",DB:"Data Directives",DQ:"UBAQ Directives"},Gn=class extends pe.TreeItem{constructor(e){super(yl[e],pe.TreeItemCollapsibleState.Collapsed),this.source=e,this.contextValue="bpm-group",this.iconPath=new pe.ThemeIcon(e==="DB"?"database":e==="DQ"?"table":"server-process")}},Nr=class extends pe.TreeItem{constructor(e,n){super(e.replace(/^Ice\./,""),pe.TreeItemCollapsibleState.Collapsed),this.queryKey=e,this.methods=n,this.contextValue="bpm-query",this.iconPath=new pe.ThemeIcon("table");let r=n.reduce((o,i)=>o+i.directives.length,0);this.description=`${r} directive${r===1?"":"s"}`,this.tooltip=e}},Br=class extends pe.TreeItem{constructor(e){let n=`${e.SystemCode}.${e.ServiceKind}.${e.ServiceName}`;super(n,pe.TreeItemCollapsibleState.Collapsed),this.svc=e,this.contextValue="bpm-service",this.iconPath=new pe.ThemeIcon("server"),this.tooltip=`${e.SystemCode} / ${e.ServiceKind} / ${e.ServiceName}`}},fn=class extends pe.TreeItem{constructor(e,n,r){super(r||e.Name,pe.TreeItemCollapsibleState.Collapsed),this.method=e,this.directives=n,this.contextValue="bpm-method";let o=Kn.bpmSourceOf(e),i=[];if(o==="BO")e.HasPreProcessing&&i.push("Pre"),e.HasBaseProcessing&&i.push("Base"),e.HasPostProcessing&&i.push("Post");else for(let s of[...new Set((n||[]).map(a=>a.DirectiveType))].sort())i.push(Kn.directiveTypeLabel(o,s));e.Disabled&&i.push("Disabled"),e.HasOutdatedDirectives&&i.push("\u26A0 Outdated"),this.description=i.join(" \xB7 ")||"No directives",this.tooltip=[`${e.BpMethodCode}`,`Source: ${e.Source}`,i.length?`Flags: ${i.join(", ")}`:""].filter(Boolean).join(`
`),e.Disabled?this.iconPath=new pe.ThemeIcon("circle-slash",new pe.ThemeColor("charts.red")):e.HasOutdatedDirectives?this.iconPath=new pe.ThemeIcon("warning",new pe.ThemeColor("charts.yellow")):i.length>0?this.iconPath=new pe.ThemeIcon("symbol-event",new pe.ThemeColor("charts.blue")):this.iconPath=new pe.ThemeIcon("symbol-event")}},$o=class extends pe.TreeItem{constructor(e){super(e.Name,pe.TreeItemCollapsibleState.None),this.directive=e;let n=Kn.directiveTypeLabel(Kn.bpmSourceOf(e),e.DirectiveType),{hasCustomCode:r}=Kn.extractBpmCode(e.Body);this.description=[n,e.IsEnabled?"":"Disabled",r?"":"No code",e.DirectiveGroup?`[${e.DirectiveGroup}]`:""].filter(Boolean).join(" \xB7 "),this.contextValue=r?"bpm-directive-code":"bpm-directive-nocode",r||(this.command={command:"efx.bpm.openWidgetPanel",title:"Open Widget Panel",arguments:[{directive:e}]}),this.tooltip=[e.Name,`Type: ${n}`,`Enabled: ${e.IsEnabled}`,`Group: ${e.DirectiveGroup||"(none)"}`,r?"Has custom C# code":"No custom code (widget/condition only)",e.CompilerDiagnostics?`Diagnostics: ${e.CompilerDiagnostics}`:""].filter(Boolean).join(`
`),e.IsEnabled?r?e.DirectiveType===1?this.iconPath=new pe.ThemeIcon("arrow-up",new pe.ThemeColor("charts.blue")):e.DirectiveType===3?this.iconPath=new pe.ThemeIcon("arrow-down",new pe.ThemeColor("charts.green")):this.iconPath=new pe.ThemeIcon("symbol-event"):this.iconPath=new pe.ThemeIcon("gear"):this.iconPath=new pe.ThemeIcon("circle-slash",new pe.ThemeColor("charts.red")),r&&(this.command={command:"efx.bpm.pullDirective",title:"Pull Directive Code",arguments:[{directive:e}]})}};Ge.BpmGroupNode=Gn;Ge.BpmQueryNode=Nr;Ge.BpmServiceNode=Br;Ge.BpmMethodNode=fn;Ge.BpmDirectiveNode=$o;var Xi=class{constructor(e){this.bpmClient=e,this._onDidChangeTreeData=new pe.EventEmitter,this.onDidChangeTreeData=this._onDidChangeTreeData.event,this.services=[],this.methodCache=new Map,this.sourceCache=new Map}setClient(e){this.bpmClient=e}async refresh(){if(!this.bpmClient){pe.window.showWarningMessage("BPM: Configure EFx connection first");return}try{this.services=await this.bpmClient.getBpmServices(),this.methodCache.clear(),this.sourceCache.clear(),this._onDidChangeTreeData.fire(void 0),pe.window.showInformationMessage(`BPM: Loaded ${this.services.length} services`)}catch(e){pe.window.showErrorMessage(`BPM: Failed to load services: ${e.message}`)}}invalidateService(e,n,r){let o=`${e}.${n}.${r}`;this.methodCache.delete(o)}invalidateSource(e){this.sourceCache.delete(e)}async _loadSource(e){let n=this.sourceCache.get(e);if(n)return n;let r=await this.bpmClient.getBpmRowsBySource(e);return n={methods:r.methods.map(o=>({...o,Source:e})),directives:r.directives.map(o=>({...o,Source:e}))},this.sourceCache.set(e,n),n}_methodsWithDirectives(e){let n=new Map;for(let o of e.directives)n.has(o.BpMethodCode)||n.set(o.BpMethodCode,[]),n.get(o.BpMethodCode).push(o);let r=[];for(let[o,i]of n){let s=e.methods.find(a=>a.BpMethodCode===o)||{BpMethodCode:o,Name:o.split(".").pop(),Source:i[0].Source};r.push({method:s,directives:i})}return r.sort((o,i)=>o.method.BpMethodCode.localeCompare(i.method.BpMethodCode))}getTreeItem(e){return e}async getChildren(e){if(!this.bpmClient)return[];if(!e)return Kn.BPM_SOURCES.map(n=>new Gn(n));if(e instanceof Gn&&e.source!=="BO"){let n;try{n=await this._loadSource(e.source)}catch(i){return pe.window.showErrorMessage(`BPM: Failed to load ${yl[e.source]}: ${i.message}`),[]}let r=this._methodsWithDirectives(n);if(e.source==="DB")return r.map(({method:i,directives:s})=>new fn(i,s,i.BpMethodCode.replace(/\.Update$/,"")));let o=new Map;for(let i of r){let s=i.method.BpMethodCode,a=s.slice(0,s.lastIndexOf("."));o.has(a)||o.set(a,[]),o.get(a).push(i)}return[...o.entries()].sort((i,s)=>i[0].localeCompare(s[0])).map(([i,s])=>new Nr(i,s))}if(e instanceof Nr)return e.methods.map(({method:n,directives:r})=>new fn(n,r,n.BpMethodCode.split(".").pop()));if(e instanceof Gn)return this.services.sort((n,r)=>{let o=`${n.SystemCode}.${n.ServiceKind}.${n.ServiceName}`,i=`${r.SystemCode}.${r.ServiceKind}.${r.ServiceName}`;return o.localeCompare(i)}).map(n=>new Br(n));if(e instanceof Br){let{SystemCode:n,ServiceKind:r,ServiceName:o}=e.svc,i=`${n}.${r}.${o}`,s=this.methodCache.get(i);if(!s)try{s=await this.bpmClient.getBpmMethodsByService(n,r,o),this.methodCache.set(i,s)}catch(l){return pe.window.showErrorMessage(`BPM: Failed to load methods: ${l.message}`),[]}let{methods:a,directives:c}=s;return a.sort((l,u)=>l.Name.localeCompare(u.Name)).map(l=>{let u=c.filter(p=>p.BpMethodCode===l.BpMethodCode);return new fn(l,u)})}if(e instanceof fn){let n=e.directives;return!n||n.length===0?[]:n.sort((r,o)=>r.DirectiveType!==o.DirectiveType?r.DirectiveType-o.DirectiveType:(r.Order||0)-(o.Order||0)).map(r=>new $o(r))}return[]}};Ge.BpmTreeProvider=Xi});var Bo=se((fw,wl)=>{"use strict";var mn=require("vscode"),{parseDirective:qh,setNodeCode:jh,setRaiseExceptionMessage:Wh,setNodeAttrs:Hh,setConditionChildren:Vh,setInvokeFunctionAction:zh,setActionField:Kh}=Lt(),No=new Map;async function Gh(t,e){let n=No.get(e.key);if(n){n.panel.reveal(mn.ViewColumn.One);return}let r;try{r=await e.loadXaml()}catch(s){mn.window.showErrorMessage(`Widget panel: could not load ${e.title} \u2014 ${s.message}`);return}let o=mn.window.createWebviewPanel("epicorWidgets",e.title,mn.ViewColumn.One,{enableScripts:!0,retainContextWhenHidden:!0}),i={panel:o,host:e,xaml:r,render:()=>{}};No.set(e.key,i),o.onDidDispose(()=>No.delete(e.key),null,t.subscriptions),i.render=()=>{let s=qh(i.xaml);if(!s||s.nodes.length===0){o.webview.html=Jh("Could not parse the widget XAML, or no widget nodes were found.<br>This may be a pure C# implementation with no visual widgets.");return}let a={nodes:s.nodes.map(c=>({id:c.id,type:c.type,widget:c.widget?{localName:c.widget.localName,label:c.widget.label,code:c.widget.code,message:c.widget.message,attrs:c.widget.attrs,conditions:c.widget.conditions,paramBindings:c.widget.paramBindings,actionExpressionText:c.widget.actionExpressionText,actionFieldInfo:c.widget.actionFieldInfo}:null,x:c.x,y:c.y})),edges:s.edges};o.webview.html=Xh(e.heading,e.badge||"",a)},i.render(),o.webview.onDidReceiveMessage(async s=>{s.type==="saveCode"?await Yn(i,()=>jh(i.xaml,s.nodeId,s.code)):s.type==="saveMessage"?await Yn(i,()=>Wh(i.xaml,s.nodeId,s.message)):s.type==="saveAttrs"?await Yn(i,()=>Hh(i.xaml,s.nodeId,s.attrs)):s.type==="saveConditions"?await Yn(i,()=>Vh(i.xaml,s.nodeId,s.conditions)):s.type==="saveInvokeFunction"?await Yn(i,()=>zh(i.xaml,s.nodeId,s.attrs,s.paramBindings)):s.type==="saveActionField"?await Yn(i,()=>Kh(i.xaml,s.nodeId,s.expressionText,s.fieldInfo)):s.type==="openCode"&&await mn.commands.executeCommand("efx.widget.openCode",{panelKey:e.key,meta:e.meta,title:e.title,nodeId:s.nodeId,label:s.label||"Custom Code",code:s.code||""})},null,t.subscriptions)}async function Yn(t,e){let{panel:n,host:r}=t;try{n.webview.postMessage({type:"saving"});let o=e();await r.saveXaml(o),t.xaml=o,n.webview.postMessage({type:"saved"}),mn.window.showInformationMessage(`${r.heading}: saved.`)}catch(o){n.webview.postMessage({type:"saveError",message:o.message}),mn.window.showErrorMessage(`Widget push failed: ${o.message}`)}}async function Yh(t,e,n){let r=await t.loadXaml(),o=$r().setNodeCode(r,e,n);await t.saveXaml(o);let i=No.get(t.key);return i&&(i.xaml=o,i.render()),o}function Jh(t){return`<!DOCTYPE html><html><body style="color:#f87171;font-family:sans-serif;padding:24px;background:#1e1e1e;font-size:13px">${t}</body></html>`}function Xh(t,e,n){let r=Qh(),o=JSON.stringify(n),i=JSON.stringify(t),s=JSON.stringify(e);return`<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${r}';">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#1e1e1e;color:#d4d4d4;font-family:var(--vscode-font-family,system-ui,sans-serif);font-size:13px;display:flex;flex-direction:column;height:100vh;overflow:hidden}
#hdr{padding:8px 12px;background:#252526;border-bottom:1px solid #3e3e42;display:flex;align-items:center;gap:8px;flex-shrink:0}
#hdr h2{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.badge{background:#0e639c;color:#fff;padding:2px 8px;border-radius:3px;font-size:11px}
#cwrap{flex:1;overflow:auto;position:relative;min-height:150px}
#canvas{position:relative}
#esvg{position:absolute;top:0;left:0;pointer-events:none;overflow:visible}
.nd{position:absolute;border-radius:5px;border:2px solid;padding:6px 10px;cursor:pointer;user-select:none;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:filter .1s}
.nd:hover{filter:brightness(1.25)}
.nd.sel{outline:2px solid rgba(255,255,255,.7);outline-offset:2px}
.nl{font-size:11px;font-weight:600;text-align:center;line-height:1.3}
.ns{font-size:10px;opacity:.6;text-align:center;margin-top:2px}
#props{flex-shrink:0;border-top:1px solid #3e3e42;background:#252526;max-height:260px;overflow-y:auto}
#pi{padding:10px 12px}
#pt{font-weight:600;margin-bottom:6px;font-size:12px;color:#9ca3af}
textarea,input[type=text]{width:100%;background:#1e1e1e;color:#d4d4d4;border:1px solid #3e3e42;border-radius:3px;padding:5px 7px;font-family:'Menlo','Consolas',monospace;font-size:12px}
textarea{resize:vertical;min-height:90px}
button{background:#0e639c;color:#fff;border:none;padding:5px 14px;border-radius:3px;cursor:pointer;font-size:12px;margin-top:6px}
button:hover{background:#1177bb}
button:disabled{opacity:.5;cursor:default}
.ro{color:#6b7280;font-style:italic;font-size:12px}
.ar{font-size:11px;margin:2px 0}.ak{color:#9ca3af}
</style></head><body>
<div id="hdr"><h2 id="dn"></h2><span id="db" class="badge"></span></div>
<div id="cwrap"><div id="canvas">
<svg id="esvg"><defs><marker id="arr" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3z" fill="#6b7280"/></marker></defs></svg>
</div></div>
<div id="props"><div id="pi">
<div id="pt">Click a node to inspect or edit</div>
<div id="pb"></div>
</div></div>
<script nonce="${r}">
const vscode=acquireVsCodeApi();
const G=${o},DN=${i},TL=${s};
const NW=160,NH=56,CW=140,CH=70,PAD=60;
const ST={
  CustomCodeAction:        {bg:'#3b1f5e',bd:'#7c3aed',fg:'#e9d5ff'},
  CustomCodeCondition:     {bg:'#1e3a5f',bd:'#2563eb',fg:'#bfdbfe'},
  EnableDirectivesAction:  {bg:'#14532d',bd:'#16a34a',fg:'#bbf7d0'},
  EnablePostDirectiveAction:{bg:'#14532d',bd:'#16a34a',fg:'#bbf7d0'},
  RaiseExceptionAction:    {bg:'#7f1d1d',bd:'#dc2626',fg:'#fecaca'},
  SetDataFieldAction:      {bg:'#164e63',bd:'#0891b2',fg:'#a5f3fc'},
  CallMethodAction:        {bg:'#1a2f5e',bd:'#1d4ed8',fg:'#bfdbfe'},
  CompleteMethodCallAction:{bg:'#14432d',bd:'#059669',fg:'#a7f3d0'},
  SendEmailAction:         {bg:'#1e3040',bd:'#0ea5e9',fg:'#bae6fd'},
  LogMessageAction:        {bg:'#2d2d2d',bd:'#6b7280',fg:'#e5e7eb'},
  ShowMessageAction:       {bg:'#2d2d2d',bd:'#6b7280',fg:'#e5e7eb'},
  InvokeEpicorFunctionAction2:{bg:'#1a2a3a',bd:'#38bdf8',fg:'#7dd3fc'},
  InvokeEpicorFunctionAction: {bg:'#1a2a3a',bd:'#38bdf8',fg:'#7dd3fc'},
  SetBpmDataFieldAction:   {bg:'#1a3040',bd:'#0284c7',fg:'#7dd3fc'},
};
const DS={bg:'#2d2d2d',bd:'#6b7280',fg:'#e5e7eb'};
document.getElementById('dn').textContent=DN;
document.getElementById('db').textContent=TL;
const nm={};G.nodes.forEach(n=>nm[n.id]=n);
// Auto-layout fallback: if all nodes cluster at (0,0) positions weren't parsed
const allZero=G.nodes.every(n=>n.x===0&&n.y===0);
if(allZero&&G.nodes.length>0){
  // BFS from start, assign positions in rows
  const visited=new Set(),queue=[{id:G.nodes[0].id,col:0,row:0}];
  const rowCounts={};
  while(queue.length){
    const {id,row}=queue.shift();
    if(visited.has(id))continue;
    visited.add(id);
    rowCounts[row]=(rowCounts[row]||0);
    const col=rowCounts[row]++;
    const n=nm[id];
    if(n){n.x=PAD+col*200;n.y=PAD+row*120;}
    G.edges.filter(e=>e.from===id&&e.to).forEach(e=>queue.push({id:e.to,col:0,row:row+1}));
  }
}
let mx=400,my=300;
G.nodes.forEach(n=>{const w=n.type==='condition'?CW:NW,h=n.type==='condition'?CH:NH;mx=Math.max(mx,n.x+w+PAD);my=Math.max(my,n.y+h+PAD);});
const cv=document.getElementById('canvas');
cv.style.width=mx+'px';cv.style.height=my+'px';
const sv=document.getElementById('esvg');
sv.setAttribute('width',mx);sv.setAttribute('height',my);
const isCode=n=>n?.widget?.localName==='CustomCodeAction'||n?.widget?.localName==='CustomCodeCondition';
G.nodes.forEach(n=>{
  const w=n.type==='condition'?CW:NW,h=n.type==='condition'?CH:NH;
  const s=ST[n.widget?.localName]||DS;
  const d=document.createElement('div');
  d.className='nd';d.dataset.id=n.id;
  d.style.cssText='left:'+n.x+'px;top:'+n.y+'px;width:'+w+'px;height:'+h+'px;background:'+s.bg+';border-color:'+s.bd+';color:'+s.fg;
  const l=document.createElement('div');l.className='nl';
  l.textContent=n.widget?.label||(n.type==='condition'?'Condition':'Step');
  d.appendChild(l);
  if(isCode(n)){
    const ss=document.createElement('div');ss.className='ns';ss.textContent='double-click to edit C#';d.appendChild(ss);
    d.title='Double-click to open this widget\u2019s C# in an editor';
    d.addEventListener('dblclick',()=>openCode(n));
  } else if(n.type==='condition'){const ss=document.createElement('div');ss.className='ns';ss.textContent='True / False';d.appendChild(ss);}
  d.addEventListener('click',()=>sel(n.id));
  cv.appendChild(d);
});
function openCode(n){
  vscode.postMessage({type:'openCode',nodeId:n.id,label:n.widget?.label||'Custom Code',code:n.widget?.code||''});
}
G.edges.forEach(e=>{
  if(!e.from||!e.to)return;
  const s=nm[e.from],d=nm[e.to];if(!s||!d)return;
  const sw=s.type==='condition'?CW:NW,sh=s.type==='condition'?CH:NH,dw=d.type==='condition'?CW:NW;
  const sx=s.x+sw/2,sy=s.y+sh,tx=d.x+dw/2,ty=d.y;
  const c=Math.max(40,Math.abs(ty-sy)*.5);
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d','M'+sx+','+sy+' C'+sx+','+(sy+c)+' '+tx+','+(ty-c)+' '+tx+','+ty);
  p.setAttribute('stroke','#6b7280');p.setAttribute('stroke-width','1.5');
  p.setAttribute('fill','none');p.setAttribute('marker-end','url(#arr)');
  sv.appendChild(p);
  if(e.label){
    const t=document.createElementNS('http://www.w3.org/2000/svg','text');
    t.setAttribute('x',(sx+tx)/2+4);t.setAttribute('y',(sy+ty)/2);
    t.setAttribute('fill','#9ca3af');t.setAttribute('font-size','11');
    t.textContent=e.label;sv.appendChild(t);
  }
});
// Structural attrs \u2014 never display or edit these
const STRUCTURAL=new Set(['Id','ValidationState','TerminateOnError','IsNewRow','RowMod','BitFlag','SysRevID','SysRowID']);
// Whitelisted editable attrs per widget type. Multiple candidates per concept
// because Epicor uses slightly different names across versions.
// Only attrs that actually exist on the node element will be shown.
const EDITABLE={
  SetDataFieldAction:        [{k:'TableName'},{k:'FieldName'},{k:'NewValue'},{k:'Value'},{k:'SetValueType'},{k:'ValueType'}],
  EnableDirectivesAction:    [{k:'DirectiveName'},{k:'GroupName'},{k:'DirectiveGroup'}],
  EnablePostDirectiveAction: [{k:'DirectiveName'},{k:'GroupName'},{k:'DirectiveGroup'}],
  FieldCondition:            [{k:'LeftValue'},{k:'Left'},{k:'FieldName'},{k:'Operator'},{k:'RightValue'},{k:'Right'},{k:'CompareValue'}],
  LogMessageAction:          [{k:'Message',rows:3},{k:'Severity'}],
  ShowMessageAction:         [{k:'Message',rows:3},{k:'Title'}],
  CallMethodAction:          [{k:'SvcCode'},{k:'MethodCode'},{k:'BOName'},{k:'MethodName'}],
  CompleteMethodCallAction:  [{k:'SvcCode'},{k:'MethodCode'},{k:'BOName'},{k:'MethodName'}],
  SendEmailAction:           [{k:'To'},{k:'CC'},{k:'From'},{k:'Subject'},{k:'Body',rows:4}],
  ActivityTrackingAction:    [{k:'Description'},{k:'Status'}],
  AttachDataTagAction:       [{k:'TagID'},{k:'DataTagID'}],
  RemoveDataTagAction:       [{k:'TagID'},{k:'DataTagID'}],
  InvokeFunctionAction:      [{k:'FunctionCode'},{k:'LibraryCode'}],
  InvokeExternalMethodAction:[{k:'AssemblyName'},{k:'TypeName'},{k:'MethodName'}],
  BpmDataFormAction:         [{k:'FormId'},{k:'ShowAlways'},{k:'Company'},{k:'CustomizationId'},{k:'CustomizationKey1'},{k:'CustomizationKey3'},{k:'CustomizationTypeCode'}],
  BpmDataFormAction2:        [{k:'FormId'},{k:'ShowAlways'},{k:'Company'},{k:'CustomizationId'},{k:'CustomizationKey1'},{k:'CustomizationKey3'},{k:'CustomizationTypeCode'}],
};
let sid=null;
function addLbl(parent,text){const d=document.createElement('div');d.style.cssText='font-size:11px;color:#9ca3af;margin-top:6px;margin-bottom:2px';d.textContent=text;parent.appendChild(d);}
function addRo(parent,k,v){const d=document.createElement('div');d.className='ar';d.innerHTML='<span class="ak">'+esc(k)+':</span> '+esc(String(v));parent.appendChild(d);}
function mkInput(v,rows){
  if(rows&&rows>1){const t=document.createElement('textarea');t.value=v;t.rows=rows;return t;}
  const i=document.createElement('input');i.type='text';i.value=v;return i;
}
function sel(id){
  document.querySelectorAll('.nd.sel').forEach(e=>e.classList.remove('sel'));
  const el=document.querySelector('.nd[data-id="'+CSS.escape(id)+'"]');
  if(el)el.classList.add('sel');
  sid=id;
  const n=nm[id];if(!n)return;
  const pt=document.getElementById('pt'),pb=document.getElementById('pb');
  pt.textContent=n.widget?.label||n.type;pt.style.color='#d4d4d4';
  pb.innerHTML='';
  const wn=n.widget?.localName||'';
  const attrs=n.widget?.attrs||{};

  if(wn==='CustomCodeAction'||wn==='CustomCodeCondition'){
    const hint=document.createElement('div');
    hint.style.cssText='font-size:11px;color:#9ca3af;margin-bottom:4px';
    hint.textContent='Double-click the widget to edit this C# in a full editor.';
    pb.appendChild(hint);
    addLbl(pb,'C# Code');
    const ta=document.createElement('textarea');ta.value=n.widget.code||'';ta.rows=7;pb.appendChild(ta);
    const btn=mkBtn('Push to Epicor',()=>{btn.disabled=true;btn.textContent='Saving\u2026';vscode.postMessage({type:'saveCode',nodeId:id,code:ta.value});});
    pb.appendChild(btn);
    return;
  }
  if(wn==='RaiseExceptionAction'){
    addLbl(pb,'Exception Message');
    const inp=document.createElement('input');inp.type='text';inp.value=n.widget.message||'';inp.placeholder='Exception message\u2026';pb.appendChild(inp);
    const btn=mkBtn('Push to Epicor',()=>{btn.disabled=true;btn.textContent='Saving\u2026';vscode.postMessage({type:'saveMessage',nodeId:id,message:inp.value});});
    pb.appendChild(btn);
    return;
  }
  if(wn==='ConditionBlock'){
    const conds=n.widget.conditions||[];
    if(!conds.length){const d=document.createElement('div');d.className='ro';d.textContent='No child conditions found in XAML.';pb.appendChild(d);return;}
    // Actual XAML enum values (Epicor uses these, not Equal/NotEqual)
    const COND_OPS=[['EqualsTo','is equal to'],['NotEqualsTo','is not equal to'],['LessThen','is less than'],['LessThenOrEquals','is less or equal to'],['MoreThen','is more than'],['MoreThenOrEquals','is more or equal to'],['BeginsWith','begins with'],['EndsWith','ends with'],['Contains','contains'],['Matches','matches']];
    const ITEM_OPS=[['None','(first)'],['And','AND'],['Or','OR']];
    const condInputMaps=[];
    conds.forEach((cond,ci)=>{
      if(ci>0){const hr=document.createElement('div');hr.style.cssText='margin:10px 0 4px;border-top:1px solid #3e3e42';pb.appendChild(hr);}
      const hdr=document.createElement('div');hdr.style.cssText='font-size:10px;color:#6b7280;margin-bottom:4px;text-transform:uppercase;letter-spacing:.05em';
      hdr.textContent=(ci===0?'':'')+'Condition '+(ci+1);pb.appendChild(hdr);
      const im={condAttrs:{},expressionInp:null,itemOpSel:null};

      // AND/OR connector (ConditionBlockItem.Operator)
      if(ci>0){
        addLbl(pb,'Join operator');
        const sel=document.createElement('select');
        sel.style.cssText='width:100%;background:#1e1e1e;color:#d4d4d4;border:1px solid #3e3e42;border-radius:3px;padding:5px 7px;font-size:12px';
        ITEM_OPS.forEach(([val,lbl])=>{const o=document.createElement('option');o.value=val;o.textContent=lbl;if(val===cond.itemOperator)o.selected=true;sel.appendChild(o);});
        pb.appendChild(sel);im.itemOpSel=sel;
      }

      // Field info \u2014 editable (table + column as separate inputs)
      let tableInp=null,colInp=null;
      if(cond.fieldInfo){
        addLbl(pb,'Table');
        tableInp=document.createElement('input');tableInp.type='text';tableInp.value=cond.fieldInfo.tableName||'';pb.appendChild(tableInp);
        addLbl(pb,'Column');
        colInp=document.createElement('input');colInp.type='text';colInp.value=cond.fieldInfo.columnName||'';pb.appendChild(colInp);
      }
      im.tableInp=tableInp;im.colInp=colInp;

      // Condition operator (EqualsTo, MoreThen, etc.)
      const opVal=cond.attrs['Operator']||'';
      if(opVal){
        addLbl(pb,'Operator');
        const sel=document.createElement('select');
        sel.style.cssText='width:100%;background:#1e1e1e;color:#d4d4d4;border:1px solid #3e3e42;border-radius:3px;padding:5px 7px;font-size:12px';
        COND_OPS.forEach(([val,lbl])=>{const o=document.createElement('option');o.value=val;o.textContent=lbl;if(val===opVal)o.selected=true;sel.appendChild(o);});
        if(!COND_OPS.find(([v])=>v===opVal)){const o=document.createElement('option');o.value=opVal;o.textContent=opVal;o.selected=true;sel.appendChild(o);}
        pb.appendChild(sel);im.condAttrs['Operator']=sel;
      }

      // Filter attr (Added/Updated/Changed) if present
      const filterVal=cond.attrs['Filter'];
      if(filterVal!==undefined){
        addLbl(pb,'Filter (row state)');
        const inp=document.createElement('input');inp.type='text';inp.value=filterVal;
        pb.appendChild(inp);im.condAttrs['Filter']=inp;
      }

      // Expression text (the value being compared)
      if(cond.expressionText!==null&&cond.expressionText!==undefined){
        addLbl(pb,'Comparison (C# Expression)');
        const inp=document.createElement('input');inp.type='text';inp.value=cond.expressionText;
        pb.appendChild(inp);im.expressionInp=inp;
      }

      // CustomCodeCondition: show code
      if(cond.localName==='CustomCodeCondition'&&cond.attrs['Code']!==undefined){
        addLbl(pb,'C# Code');
        const ta=document.createElement('textarea');ta.value=cond.attrs['Code']||'';ta.rows=5;
        pb.appendChild(ta);im.condAttrs['Code']=ta;
      }

      condInputMaps.push({index:ci,map:im});
    });
    const btn=mkBtn('Push to Epicor',()=>{
      const updates=condInputMaps.map(({index,map})=>{
        const condAttrs={};
        Object.entries(map.condAttrs).forEach(([k,el])=>{condAttrs[k]=el.value;});
        const u={index,conditionAttrs:condAttrs};
        if(map.expressionInp)u.expressionText=map.expressionInp.value;
        if(map.itemOpSel)u.itemOperator=map.itemOpSel.value;
        if(map.tableInp||map.colInp)u.fieldInfo={tableName:map.tableInp?.value,columnName:map.colInp?.value};
        return u;
      });
      btn.disabled=true;btn.textContent='Saving\u2026';
      vscode.postMessage({type:'saveConditions',nodeId:id,conditions:updates});
    });
    pb.appendChild(btn);
    return;
  }

  if(wn==='InvokeEpicorFunctionAction2'||wn==='InvokeEpicorFunctionAction'){
    addLbl(pb,'Function ID');
    const fidInp=document.createElement('input');fidInp.type='text';fidInp.value=attrs['FunctionId']||'';pb.appendChild(fidInp);
    addLbl(pb,'Library ID');
    const lidInp=document.createElement('input');lidInp.type='text';lidInp.value=attrs['LibraryId']||'';pb.appendChild(lidInp);
    const pbs=n.widget.paramBindings||[];
    const paramInputs={};
    const inputs=pbs.filter(p=>p.paramDirection==='Input');
    const outputs=pbs.filter(p=>p.paramDirection==='Output');
    function secHdr(txt){const d=document.createElement('div');d.style.cssText='font-size:10px;color:#6b7280;margin-top:10px;margin-bottom:4px;text-transform:uppercase;letter-spacing:.05em';d.textContent=txt;pb.appendChild(d);}
    if(inputs.length){secHdr('Input Parameters');inputs.forEach(p=>{addLbl(pb,p.paramName+' \u2192');const inp=document.createElement('input');inp.type='text';inp.value=p.variableName;pb.appendChild(inp);paramInputs[p.paramName]=inp;});}
    if(outputs.length){secHdr('Output Parameters');outputs.forEach(p=>{addLbl(pb,p.paramName+' \u2190');const inp=document.createElement('input');inp.type='text';inp.value=p.variableName;pb.appendChild(inp);paramInputs[p.paramName]=inp;});}
    const btn=mkBtn('Push to Epicor',()=>{
      const updatedParams=(n.widget.paramBindings||[]).map(p=>({paramName:p.paramName,variableName:paramInputs[p.paramName]?paramInputs[p.paramName].value:p.variableName}));
      btn.disabled=true;btn.textContent='Saving\u2026';
      vscode.postMessage({type:'saveInvokeFunction',nodeId:id,attrs:{FunctionId:fidInp.value,LibraryId:lidInp.value},paramBindings:updatedParams});
    });
    pb.appendChild(btn);
    return;
  }
  if(wn==='SetBpmDataFieldAction'){
    const fi=n.widget.actionFieldInfo||{};
    const et=n.widget.actionExpressionText;
    addLbl(pb,'Table');
    const tblInp=document.createElement('input');tblInp.type='text';tblInp.value=fi.tableName||'';pb.appendChild(tblInp);
    addLbl(pb,'Column');
    const colInp=document.createElement('input');colInp.type='text';colInp.value=fi.columnName||'';pb.appendChild(colInp);
    let expInp=null;
    if(et!==null&&et!==undefined){
      addLbl(pb,'Value (C# Expression)');
      expInp=document.createElement('input');expInp.type='text';expInp.value=et;pb.appendChild(expInp);
    }
    const btn=mkBtn('Push to Epicor',()=>{
      btn.disabled=true;btn.textContent='Saving\u2026';
      vscode.postMessage({type:'saveActionField',nodeId:id,expressionText:expInp?expInp.value:undefined,fieldInfo:{tableName:tblInp.value,columnName:colInp.value}});
    });
    pb.appendChild(btn);
    return;
  }
  // Generic whitelist-driven editor
  const specs=EDITABLE[wn]||[];
  const allPairs=Object.entries(attrs).filter(([k])=>!k.startsWith('xmlns')&&!k.startsWith('x:')&&!STRUCTURAL.has(k));
  const editableKeySet=new Set(specs.map(s=>s.k));
  const editPairs=allPairs.filter(([k])=>editableKeySet.has(k));
  const roPairs  =allPairs.filter(([k])=>!editableKeySet.has(k));

  const inputMap={};
  if(editPairs.length){
    // Render inputs in whitelist order so related fields stay grouped
    specs.filter(s=>editPairs.find(([k])=>k===s.k)).forEach(s=>{
      const pair=editPairs.find(([k])=>k===s.k);if(!pair)return;
      const [k,v]=pair;
      addLbl(pb,k);
      const inp=mkInput(v,s.rows);pb.appendChild(inp);
      inputMap[k]=inp;
    });
    const btn=mkBtn('Push to Epicor',()=>{
      const toSave={};
      Object.entries(inputMap).forEach(([k,inp])=>{toSave[k]=inp.value;});
      btn.disabled=true;btn.textContent='Saving\u2026';
      vscode.postMessage({type:'saveAttrs',nodeId:id,attrs:toSave});
    });
    pb.appendChild(btn);
  } else if(!n.widget){
    const d=document.createElement('div');d.className='ro';d.textContent='No widget data.';pb.appendChild(d);
  } else if(specs.length===0){
    const d=document.createElement('div');d.className='ro';d.textContent='Read-only \u2014 no editable properties defined for '+wn+'.';pb.appendChild(d);
  } else {
    const d=document.createElement('div');d.className='ro';d.textContent='No recognised attributes found on this node. Check read-only attrs below.';pb.appendChild(d);
  }

  if(roPairs.length){
    if(editPairs.length){const hr=document.createElement('div');hr.style.cssText='margin:10px 0 4px;border-top:1px solid #3e3e42';pb.appendChild(hr);}
    const lbl=document.createElement('div');lbl.style.cssText='font-size:10px;color:#6b7280;margin-bottom:4px;text-transform:uppercase;letter-spacing:.05em';lbl.textContent='Other attributes (read-only)';pb.appendChild(lbl);
    roPairs.forEach(([k,v])=>addRo(pb,k,v));
  }
}
function mkBtn(t,fn){const b=document.createElement('button');b.textContent=t;b.onclick=fn;return b;}
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
window.addEventListener('message',e=>{
  const m=e.data,btn=document.querySelector('button:disabled');
  if(m.type==='saved'&&btn){btn.disabled=false;btn.textContent='Push to Epicor';}
  else if(m.type==='saveError'&&btn){btn.disabled=false;btn.textContent='Retry Push';}
});
</script>
</body></html>`}function Qh(){let t="",e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";for(let n=0;n<32;n++)t+=e[Math.floor(Math.random()*e.length)];return t}wl.exports={openWidgetPanel:Gh,pushNodeCode:Yh}});var Dl=se((mw,xl)=>{"use strict";var{openWidgetPanel:Zh}=Bo(),{bpmSourceOf:eg,directiveTypeLabel:tg}=zt();function vl(t,e="BO"){return tg(e,t)}function El(t,e){let n=eg(e),r=vl(e.DirectiveType,n),o=e.Body||null;return{key:`bpm:${e.DirectiveID}`,title:`BPM: ${r} ${e.Name||e.DirectiveID}`,heading:e.Name||e.DirectiveID,badge:r,meta:{kind:"bpm",source:n,bpMethodCode:e.BpMethodCode,directiveId:e.DirectiveID,directiveType:e.DirectiveType,name:e.Name||e.DirectiveID},async loadXaml(){if(o)return o;let s=((await t.getBpmMethod(n,e.BpMethodCode))?.BpDirective||[]).find(a=>a.DirectiveID===e.DirectiveID);if(!s)throw new Error(`Directive ${e.DirectiveID} not found on ${e.BpMethodCode}`);return o=s.Body,o},async saveXaml(i){await t.saveBody(n,e.BpMethodCode,e.DirectiveID,()=>i),o=i,e.Body=i}}}function ng(t,e,n){return Zh(t,El(e,n))}xl.exports={openBpmWidgetPanel:ng,createBpmHost:El,typeLabelOf:vl}});var kl=se((hw,Al)=>{"use strict";var{openWidgetPanel:rg}=Bo(),{describeBody:Cl,packFlowXaml:og}=Et();function Sl(t,e,n,r){let o=r?Cl(r):null;async function i(){if(!o){let a=((await t.getLibrary(e))?.EfxFunction||[]).find(c=>c.FunctionID===n);if(!a)throw new Error(`Function ${e}.${n} not found on server`);o=Cl(a.Body)}if(o.kind!=="flow")throw new Error(`${e}.${n} has no widget flow \u2014 it is a code-based function`);return o}return{key:`efx:${e}.${n}`,title:`Function: ${e}.${n}`,heading:`${e}.${n}`,badge:"Function",meta:{kind:"efx",libraryId:e,functionId:n},async loadXaml(){return(await i()).xaml},async saveXaml(s){let a=await i();await t.saveFunctionBody(e,n,og(a,s)),o={...a,xaml:s}}}}function ig(t,e,n,r,o){return rg(t,Sl(e,n,r,o))}Al.exports={openEfxWidgetPanel:ig,createEfxHost:Sl}});var es=se(hn=>{"use strict";var Lr=hn&&hn.__importStar||(function(){var t=function(e){return t=Object.getOwnPropertyNames||function(n){var r=[];for(var o in n)Object.prototype.hasOwnProperty.call(n,o)&&(r[r.length]=o);return r},t(e)};return function(e){if(e&&e.__esModule)return e;var n={};if(e!=null)for(var r=t(e),o=0;o<r.length;o++)r[o]!=="default"&&(n[r[o]]=e[r[o]]);return n.default=e,n}})();Object.defineProperty(hn,"__esModule",{value:!0});hn.registerUpdateCommand=fg;hn.checkForUpdatesOnStartup=mg;hn.mcpOutdated=lg;var Fe=Lr(require("vscode")),$l=Lr(require("https")),Jn=Lr(require("fs")),Nl=Lr(require("path")),Bl=Lr(require("os")),sg="mbcpi",ag="epicor-customcode-manager",cg="cpi",Ll=`https://api.github.com/repos/${sg}/${ag}/releases/latest`,Il="efx.updateSnoozedVersion";function Ol(t,e){let n=l=>String(l||"0").replace(/^v/,"").split(".").map(u=>parseInt(u)||0),[r,o,i]=n(t),[s,a,c]=n(e);return s!==r?s>r:a!==o?a>o:c>i}function Qi(t,e=3){return new Promise((n,r)=>{let o=$l.get(t,{headers:{"User-Agent":"epicor-efx-manager-vscode"}},i=>{if((i.statusCode===301||i.statusCode===302)&&i.headers.location&&e>0)return n(Qi(i.headers.location,e-1));if(i.statusCode!==200)return i.resume(),r(new Error(`GitHub API returned ${i.statusCode}`));let s="";i.on("data",a=>{s+=a}),i.on("end",()=>{try{n(JSON.parse(s))}catch{r(new Error("Failed to parse GitHub API response"))}})});o.on("error",r),o.setTimeout(1e4,()=>{o.destroy(),r(new Error("Update check timed out"))})})}function Zi(t,e,n=5){return new Promise((r,o)=>{let i=Jn.createWriteStream(e),s=$l.get(t,{headers:{"User-Agent":"epicor-efx-manager-vscode"}},a=>{if((a.statusCode===301||a.statusCode===302)&&a.headers.location&&n>0)return i.close(),Jn.unlink(e,()=>{}),r(Zi(a.headers.location,e,n-1));if(a.statusCode!==200)return i.close(),Jn.unlink(e,()=>{}),o(new Error(`Download failed: HTTP ${a.statusCode}`));a.pipe(i),i.on("finish",()=>i.close(r)),i.on("error",c=>{Jn.unlink(e,()=>{}),o(c)})});s.on("error",a=>{Jn.unlink(e,()=>{}),o(a)}),s.setTimeout(6e4,()=>{s.destroy(),o(new Error("Download timed out"))})})}var Tl=!1;function lg(t,e){let n=t.extension&&t.extension.packageJSON&&t.extension.packageJSON.version;if(!n||e&&!Ol(e,n))return null;let r=e?`v${e}`:"an older version";return Tl||(Tl=!0,Fe.window.showWarningMessage(`EFx: Claude's EFx MCP server is ${r}; this extension is v${n}. Install the matching MCP for Claude Desktop.`,"Install update","Later").then(async o=>{if(o==="Install update")try{await dg()}catch(i){Fe.window.showErrorMessage(`EFx: MCP update failed \u2014 ${i.message}`)}})),`The EFx MCP server Claude is using is ${r}, older than the VS Code extension (v${n}). Tell the user to update it: click "Install update" in VS Code, or download the .mcpb from the latest GitHub release and open it, then restart Claude Desktop.`}async function dg(){let e=((await Qi(Ll)).assets||[]).find(r=>r.name&&r.name.endsWith(".mcpb"));if(!e)throw new Error("No .mcpb in the latest GitHub release");let n=Nl.join(Bl.tmpdir(),e.name);await Fe.window.withProgress({location:Fe.ProgressLocation.Notification,title:`EFx: Downloading ${e.name}...`,cancellable:!1},()=>Zi(e.browser_download_url,n)),await Fe.env.openExternal(Fe.Uri.file(n)),Fe.window.showInformationMessage("EFx: Claude Desktop should ask to install the MCP update. Restart Claude Desktop afterwards.")}async function ug(){let t=await Qi(Ll),e=(t.assets||[]).find(n=>n.name&&n.name.endsWith(".vsix"));if(!e)throw new Error("No .vsix asset found in latest GitHub release");return{version:(t.tag_name||"").replace(/^v/,""),tagName:t.tag_name||"",releaseNotes:t.body||"",downloadUrl:e.browser_download_url,assetName:e.name}}async function pg(t){let e=Nl.join(Bl.tmpdir(),t.assetName);await Fe.window.withProgress({location:Fe.ProgressLocation.Notification,title:`EFx: Downloading v${t.version}...`,cancellable:!1},async()=>{await Zi(t.downloadUrl,e)});let n=Fe.Uri.file(e);await Fe.commands.executeCommand("workbench.extensions.installExtension",n),setTimeout(()=>{try{Jn.unlinkSync(e)}catch{}},5e3),await Fe.window.showInformationMessage(`EFx Manager updated to v${t.version}. Reload window to activate?`,"Reload Now","Later")==="Reload Now"&&await Fe.commands.executeCommand("workbench.action.reloadWindow")}async function Fl(t,e=!1){let r=Fe.extensions.getExtension(`${cg}.epicor-efx-manager`)?.packageJSON?.version||"0.0.0",o;try{o=await ug()}catch(a){e||Fe.window.showWarningMessage(`EFx: Update check failed \u2014 ${a.message}`);return}if(!Ol(r,o.version)){e||Fe.window.showInformationMessage(`EFx Manager is up to date (v${r})`);return}let i=t.globalState.get(Il,"");if(e&&i===o.version)return;let s=await Fe.window.showInformationMessage(`EFx Manager v${o.version} is available (you have v${r})`,"Update Now","Later");if(s==="Update Now")try{await pg(o)}catch(a){Fe.window.showErrorMessage(`EFx: Update failed \u2014 ${a.message}`)}else s==="Later"&&await t.globalState.update(Il,o.version)}function fg(t){t.subscriptions.push(Fe.commands.registerCommand("efx.checkForUpdates",async()=>{await Fl(t,!1)}))}function mg(t){setTimeout(()=>{Fl(t,!0).catch(()=>{})},5e3)}});var Fr=se(Lo=>{"use strict";var _l=require("https"),Ml=require("http"),{withAuthRetry:hg}=ni();function Pl(t){let e={layout:"layout",events:"events",dataviews:"dataviews",pages:"pages",rules:"rules",tools:"tools",classicLayout:"classicLayout",orphans:"orphans",properties:"properties"},n={};for(let[r,o]of Object.entries(t||{})){if(!o)continue;let i=r.replace(/\.jsonc?$/,"");if(e[i])try{n[e[i]]=JSON.parse(o)}catch{}}return n}var Or=class{constructor(e){this.config=e}_send(e){return hg(this.config,n=>e({"Content-Type":"application/json",...n}))}_methodUrl(e){return`${this.config.serverUrl.replace(/\/$/,"")}/api/v2/odata/${this.config.company}/Ice.LIB.MetaFXSvc/${e}`}_call(e,n){return this._send(r=>this._callWith(e,n,r))}_callWith(e,n,r){return new Promise((o,i)=>{let s=this._methodUrl(e),a=new URL(s),c=a.protocol==="https:",l=c?_l:Ml,u=JSON.stringify(n),p={hostname:a.hostname,port:a.port||(c?443:80),path:a.pathname+a.search,method:"POST",headers:{...r,"Content-Length":Buffer.byteLength(u)},rejectUnauthorized:!1},y=l.request(p,A=>{let C="";A.on("data",B=>{C+=B}),A.on("end",()=>{if(A.statusCode>=200&&A.statusCode<300)try{o(C?JSON.parse(C):null)}catch{o(C)}else{let B=`HTTP ${A.statusCode}`;try{let P=JSON.parse(C);B=P.error?.message||P.ErrorMessage||JSON.stringify(P,null,2)}catch{B=C||B}console.error(`[MetaFX] ${e} failed ${A.statusCode}: body=`,C.slice(0,2e3)),console.error(`[MetaFX] ${e} request body was:`,u.slice(0,1e3)),i(Object.assign(new Error(B),{status:A.statusCode}))}})});y.on("error",i),y.write(u),y.end()})}_get(e,n){return this._send(r=>this._getWith(e,n,r))}_getWith(e,n,r){return new Promise((o,i)=>{let s=this._methodUrl(e),a=new URL(s);a.searchParams.set("request",JSON.stringify(n));let c=a.protocol==="https:",l=c?_l:Ml,u={...r};delete u["Content-Type"];let p={hostname:a.hostname,port:a.port||(c?443:80),path:a.pathname+"?"+a.searchParams.toString(),method:"GET",headers:u,rejectUnauthorized:!1},y=l.request(p,A=>{let C="";A.on("data",B=>{C+=B}),A.on("end",()=>{if(A.statusCode>=200&&A.statusCode<300)try{o(C?JSON.parse(C):null)}catch{o(C)}else{let B=`HTTP ${A.statusCode}`;try{let P=JSON.parse(C);B=P.error?.message||P.ErrorMessage||C}catch{B=C||B}console.error(`[MetaFX] GET ${e} failed ${A.statusCode}:`,C.slice(0,1e3)),i(Object.assign(new Error(B),{status:A.statusCode}))}})});y.on("error",i),y.end()})}async listApps(){let e=await this._call("GetApplications",{request:{Type:"view",SubType:"",SearchText:"",IncludeAllLayers:!0}});return Array.isArray(e?.returnObj)?e.returnObj:[]}async getLayers(e){let n=await this._call("GetLayers",{request:{ViewId:e,IncludeUnpublishedLayers:!0}}),r=n?.returnObj,o=i=>Array.isArray(i)&&i.length>0&&typeof i[0]=="object"&&i[0]!==null&&("LayerName"in i[0]||"LayerDescription"in i[0]||"TypeCode"in i[0]);if(Array.isArray(r))return r;if(r&&typeof r=="object"){let i=["Layers","layers","EpMetaFXLayerForApplicationList","LayerList","value","Value","data","Data","items","Items","Result","result","EpMetaFXLayerList","AppLayerList","LayerDescriptors"];for(let s of i)if(o(r[s]))return r[s];for(let[s,a]of Object.entries(r))if(o(a))return console.error("[MetaFX] GetLayers used layer-shaped fallback key:",s,"shape keys:",Object.keys(r)),a;for(let s of i)if(Array.isArray(r[s])&&r[s].length>0)return r[s];for(let[s,a]of Object.entries(r))if(Array.isArray(a)&&a.length>0)return console.error("[MetaFX] GetLayers used fallback key:",s,"shape keys:",Object.keys(r)),a;for(let s of i)if(Array.isArray(r[s]))return r[s]}return r!=null?console.error("[MetaFX] GetLayers returnObj (no array found):",JSON.stringify(r).slice(0,600)):console.error("[MetaFX] GetLayers result:",JSON.stringify(n).slice(0,600)),[]}async applicationExists(e){return(await this._call("ApplicationExists",{viewId:e}))?.returnObj===!0}async deleteApp(e){await this._call("DeleteApp",{viewId:e})}async exportApp(e){return(await this._call("ExportApp",{viewId:e}))?.returnObj||null}async getAppForLayer(e,n,r="Desktop"){console.log(`[MetaFX] getAppForLayer \u2192 viewId="${e}" layer="${n}"`);let o={id:e,properties:{deviceType:r||"Desktop",layers:n?[n]:[],baseAppVersion:0,layerVersion:0,mode:"AppStudio",applicationType:"view",ignorePersonalization:!1,additionalContext:{doValidation:!0,menuId:"preview",inPreviewMode:!0},checkDuplicateIds:!1,debug:!1}};console.log("[MetaFX] getAppForLayer request:",JSON.stringify(o));try{let i=await this._get("GetApp",o),s=i?.returnObj;return s?(console.log("[MetaFX] getAppForLayer OK \u2014 top-level keys:",Object.keys(s)),s):(console.error("[MetaFX] getAppForLayer: empty returnObj. Full response:",JSON.stringify(i).slice(0,500)),null)}catch(i){throw console.error(`[MetaFX] getAppForLayer failed for layer="${n}":`,i.message),i}}async getApplicationInfo(e){return(await this.listApps()).find(r=>r.Id===e)||null}async getNewApplication(e,n,r){await this._call("GetNewApplication",{request:{Id:e,Type:n,SubType:r}})}_buildLayerInfo(e,n={},r=!0){let o=n.layerDescription||"";return{ViewId:e,LayerDescription:o,LayerName:o,TypeCode:n.typeCode||"KNTCCustLayer",WIP:r,IsNew:n.isNew||!1,Company:n.company||this.config.company||"",DeviceType:"Desktop",CGCCode:"",SystemFlag:!1,HasDraftContent:r,PublishParentLayers:!1,CommentText:n.comment||"",ParentLayers:null,UserName:null,Content:null,ChangedOn:new Date().toISOString().slice(0,10)+"T00:00:00",LayerUpdatedToPropDiffFormat:null,ProcessedInfo:null,LastUpdatedBy:""}}async saveApp(e,n,r={}){let o=Pl(n),i=r.subType||o.layout?.viewType||"Dashboard";return(await this._call("SaveApp",{request:{id:e,viewType:i,...o,applicationType:"view",subApplicationType:i,uxAppVersion:0,commentText:r.comment||"",deviceType:"Desktop",layerInfo:this._buildLayerInfo(e,r,!0)}}))?.returnObj}async publishApp(e,n,r={}){let o=Pl(n),i=r.subType||o.layout?.viewType||"Dashboard";return(await this._call("PublishApp",{request:{id:e,viewType:i,...o,applicationType:"view",subApplicationType:i,uxAppVersion:0,commentText:r.comment||"",deviceType:"Desktop",layerInfo:this._buildLayerInfo(e,r,!1)}}))?.returnObj}async saveAppRequest(e){return this._sendApp("SaveApp",e)}async publishAppRequest(e){return this._sendApp("PublishApp",e)}async _sendApp(e,n){let r=await this._call(e,{request:n}),o=r&&typeof r=="object"&&(r.error?.message||r.ErrorMessage||r.returnObj?.ErrorMessage);if(o)throw new Error(o);return r?.returnObj}async exportLayers(e){return(await this._call("ExportLayers",{apps:e}))?.returnObj??null}async importLayers(e,n=!0){let r=await this._call("ImportLayers",{fileContent:{content:e,overwrite:n}});if(r&&typeof r=="object"){let o=r.error?.message||r.ErrorMessage||r.returnObj?.ErrorMessage||null;if(o)throw new Error(o)}return r}};Lo.KineticMetaFXClient=Or;Lo.KineticLayerClient=Or;Lo.KineticAppClient=Or});var rs=se((bw,Wl)=>{"use strict";var gg="KNTCCustLayer";function Ul(t){return!!t&&t.TypeCode===gg&&!t.SystemFlag&&!!t.LayerName}function gn(t){let e=[t.LayerName];return t.DeviceType&&t.DeviceType!=="Desktop"&&e.push(t.DeviceType),e.join(" \xB7 ")}function yg(t){return t?{LayerName:t.LayerName,TypeCode:t.TypeCode,DeviceType:t.DeviceType||"Desktop",Company:t.Company||"",IsPublished:t.IsPublished,HasDraftContent:t.HasDraftContent,LastUpdated:t.LastUpdated||"",LastUpdatedBy:t.LastUpdatedBy||"",CGCCode:t.CGCCode||""}:null}function bg(t,e,n){let r=y=>{let A=new Map;for(let C of y||[]){let B=(C.Layers||[]).filter(Ul).map(yg);B.length&&A.set(C.Id,{app:C,layers:B})}return A},o=y=>y.Company||"",i=(y,A)=>{let C=[...y],B=[...A],P=[],q=N=>{for(let U=0;U<C.length;U++){let z=B.findIndex(f=>N(C[U],f));z<0||(P.push([C[U],B[z]]),C.splice(U--,1),B.splice(z,1))}};n&&q((N,U)=>gn(N)===gn(U)&&o(N)===o(U)),q((N,U)=>gn(N)===gn(U));for(let N of C)P.push([N,null]);for(let N of B)P.push([null,N]);let E=new Map;for(let[N,U]of P){let z=gn(N||U);E.set(z,(E.get(z)||0)+1)}let S=new Set;return P.map(([N,U])=>{let z=N||U,f=gn(z),w=E.get(f)>1?f+" \xB7 "+(o(z)||"all companies"):f,x=2,I=w;for(;S.has(w);)w=I+" #"+x++;return S.add(w),{key:w,lA:N,lB:U}})},s=r(t),a=r(e),c=[...new Set([...s.keys(),...a.keys()])].sort(),l={"only-a":0,"only-b":0,"layers-differ":0,"in-both":0},u=c.map(y=>{let A=s.get(y),C=a.get(y),B=(A||C).app,P=i(A?A.layers:[],C?C.layers:[]).map(({key:E,lA:S,lB:N})=>({key:E,lA:S,lB:N,status:S&&N?"in-both":S?"only-a":"only-b",updatedDiffers:!!(S&&N&&(S.LastUpdated!==N.LastUpdated||S.LastUpdatedBy!==N.LastUpdatedBy)),companyDiffers:!!(S&&N&&o(S)!==o(N)),publishDiffers:!!(S&&N&&S.IsPublished!==N.IsPublished)})).sort((E,S)=>E.key.localeCompare(S.key)),q=A?C?P.some(E=>E.status!=="in-both")?"layers-differ":"in-both":"only-a":"only-b";return l[q]++,{id:y,status:q,type:B.Type,subType:B.SubType,systemApp:!!B.SystemFlag,layerCount:P.length,layerDelta:P.filter(E=>E.status!=="in-both").length,updatedDelta:P.filter(E=>E.updatedDiffers).length,layers:P}}),p={"only-a":0,"only-b":1,"layers-differ":2,"in-both":3};return u.sort((y,A)=>p[y.status]-p[A.status]||y.id.localeCompare(A.id)),{apps:u,counts:l,total:u.length}}var ql=t=>t&&typeof t=="object"&&!Array.isArray(t)&&typeof t.sourceTypeId=="string";function Kt(t,e=[]){if(Array.isArray(t)){for(let n of t)Kt(n,e);return e}if(!t||typeof t!="object")return e;if(ql(t))return e.push(t),e;for(let n of Object.keys(t))Kt(t[n],e);return e}function wg(t){let e=[];for(let n of Object.keys(t))n!=="sourceTypeId"&&Kt(t[n],e);return e}function vg(t){let e=r=>{if(Array.isArray(r))return r.map(e);if(!r||typeof r!="object")return r;if(ql(r))return{"@child":r.id};let o={};for(let i of Object.keys(r))o[i]=e(r[i]);return o},n={};for(let r of Object.keys(t))n[r]=e(t[r]);return n}function jl(t){let e=t.model||{};return e.labelText||e.title||e.caption||e.text||e.headerText||t.id}function Oo(t,e,n,r){let o=e,i=2;for(;t.has(o);)o=e+" #"+i++;t.set(o,{key:o,label:n,value:r})}function Rl(t,e){let n=new Map,r=t?t[e]:void 0;if(e==="Layout"||e==="Pages"){let o=e==="Layout"?r?[r]:[]:r||[];for(let i of o){let s=e==="Layout"?"(layout)":i.name||i.guid||"?",a={};for(let l of Object.keys(i))l!=="components"&&(a[l]=i[l]);Oo(n,s+" / (page)",s,a);let c=l=>{Oo(n,s+" / "+(l.id||l.model?.guid||"?"),l.sourceTypeId+"  "+jl(l),vg(l));for(let u of wg(l))c(u)};for(let l of Kt(i.components||[]))c(l)}return n}return Array.isArray(r)?(r.forEach((o,i)=>{let s=o&&(o.id??o.Id??o.name??o.Name);Oo(n,s!=null?String(s):"#"+i,s!=null?String(s):"#"+i,o)}),n):(r!=null&&Oo(n,"(value)",e,r),n)}function _o(t,e,n){if(Array.isArray(t))t.length||(n[e||"(root)"]="[]"),t.forEach((r,o)=>_o(r,e+"["+o+"]",n));else if(t&&typeof t=="object"){let r=Object.keys(t);r.length||(n[e||"(root)"]="{}");for(let o of r.sort())_o(t[o],e?e+"."+o:o,n)}else n[e||"(root)"]=JSON.stringify(t);return n}function ts(t){return Array.isArray(t)?t.map(ts):t&&typeof t=="object"?Object.keys(t).sort().reduce((e,n)=>(e[n]=ts(t[n]),e),{}):t}var Fo=t=>JSON.stringify(ts(t),null,2),Eg=["Layout","Pages","Events","DataViews","Rules","ToolBar","Orphans","Properties"],xg=300;function Dg(t,e){let n=[...new Set([...Eg,...Object.keys(t||{}),...Object.keys(e||{})])],r=[];for(let o of n){let i=Rl(t,o),s=Rl(e,o);if(!i.size&&!s.size)continue;let a={added:0,removed:0,changed:0,same:0},c=[],l=[...new Set([...i.keys(),...s.keys()])];for(let u of l){let p=i.get(u),y=s.get(u);if(p&&y){let A=_o(p.value,"",{}),C=_o(y.value,"",{}),B=[];for(let q of[...new Set([...Object.keys(A),...Object.keys(C)])].sort())A[q]!==C[q]&&B.push({path:q,a:A[q]??null,b:C[q]??null});if(!B.length){a.same++;continue}a.changed++;let P=B.every(q=>q.path.includes("@child"));c.push({key:u,label:p.label,status:"changed",structural:P,fields:B.slice(0,xg),fieldCount:B.length,a:Fo(p.value),b:Fo(y.value)})}else p?(a.removed++,c.push({key:u,label:p.label,status:"only-a",fields:[],fieldCount:0,a:Fo(p.value),b:""})):(a.added++,c.push({key:u,label:y.label,status:"only-b",fields:[],fieldCount:0,a:"",b:Fo(y.value)}))}r.push({name:o,counts:a,items:c})}return r}var Cg={expandedHeaderComponents:"header",extensionComponents:"ext"};function Sg(t){let e=[];for(let r of Kt(t.components||[]))e.push([r,"body"]);let n=t.model||{};for(let r of Object.keys(n))if(r!=="gridModel")for(let o of Kt(n[r]))e.push([o,Cg[r]||"body"]);return e}function Ag(t){let e=t.model||{},n={};for(let r of["title","labelText","flexBasis","columns","orientation","readonly","required","disabled","isKeyField","hidden","enableSearch","enabledCaption","disabledCaption","status","comboBoxLabel","trueCaption","falseCaption","expanded","textHAlign","fullScreenButtonVisible"])e[r]!==void 0&&e[r]!==null&&typeof e[r]!="object"?n[r]=e[r]:r==="columns"&&Array.isArray(e[r])&&(n.navColumns=e[r].filter(o=>typeof o=="string"));return e.gridModel&&Array.isArray(e.gridModel.columns)&&(n.gridColumns=e.gridModel.columns.map(r=>r&&(r.title||r.caption||r.field)).filter(Boolean).slice(0,40)),Array.isArray(e.data)&&t.sourceTypeId==="metafx-tabstrip"&&(n.tabs=e.data.map(r=>({title:r.title||r.id,page:r.page||"",selected:!!r.selected}))),Array.isArray(e.data)&&t.sourceTypeId==="erp-radio-button"&&(n.options=e.data.map(r=>r&&(r.text||r.label||r.Val||r.value)).filter(Boolean).slice(0,8)),n}function ns(t,e,n){let r=t.model||{};return{key:e+" / "+(t.id||r.guid||"?"),id:t.id||"",type:t.sourceTypeId,slot:n||"body",label:jl(t),binding:r.epBinding||"",props:Ag(t),children:Sg(t).map(([o,i])=>ns(o,e,i))}}function kg(t){if(!t)return[];let e=[];t.Layout&&e.push({key:"(layout)",caption:t.Layout.caption||"(layout)",roots:Kt(t.Layout.components||[]).map(n=>ns(n,"(layout)","body"))});for(let n of t.Pages||[]){let r=n.name||n.guid||"?";e.push({key:r,caption:n.caption||r,roots:Kt(n.components||[]).map(o=>ns(o,r,"body"))})}return e}Wl.exports={buildLayerApps:bg,diffAppSections:Dg,buildWireframe:kg,isCustomLayer:Ul,layerKey:gn}});var Hl=se((ww,Ig)=>{Ig.exports=`// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
// Compare panel \u2014 BPM + Layers tabs (webview side).
// Plain browser JS, injected after the panel's main <script>, so it shares that
// script's globals (BPM_DATA, LY_DATA, LAST_RUN, esc, jsAttr, chip, sideBySide,
// sendDiff, toggleFn, switchFnTab, setStatus, \u2026).
// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550

const STATUS_COLOR = { match: 'var(--c-match)', diff: 'var(--c-diff)', changed: 'var(--c-diff)', renamed: 'var(--c-diff)',
  'only-a': 'var(--c-only-a)', 'only-b': 'var(--c-only-b)', 'in-both': 'var(--vscode-descriptionForeground)',
  'layers-differ': 'var(--c-diff)' };
const pre = (t, dim) => \`<div class="pre-block\${dim ? ' dim' : ''}">\${esc(t || '')}</div>\`;
const tag = (t, cls) => \`<span class="tag\${cls ? ' ' + cls : ''}">\${esc(t)}</span>\`;
// Turn any string into a valid HTML id fragment (also used by the main script's handlers).
function safeId(s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, '_'); }

// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
// BPM TAB
// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550

let BPM_INDEX = new Map(); // directive key -> dir entry

function bpmFilter(f, el) {
  BPM_FILTER = f;
  document.querySelectorAll('[data-chip="bpmFilter"]').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  bpmApply();
}

function renderBpmSummary() {
  const c = BPM_DATA.counts, ea = esc(LAST_RUN.profileA), eb = esc(LAST_RUN.profileB);
  BPM_INDEX = new Map();
  for (const s of BPM_DATA.services) for (const m of s.methods) for (const d of m.dirs) BPM_INDEX.set(d.key, d);
  document.getElementById('bpmSummary').innerHTML =
    chip('all',     'chip-all',    'All',            'bpmFilter', BPM_DATA.total) +
    chip('diff',    'chip-diff',   'Different',      'bpmFilter', c.diff) +
    chip('only-a',  'chip-only-a', 'Deleted (not in ' + eb + ')',  'bpmFilter', c['only-a']) +
    chip('only-b',  'chip-only-b', 'Added (not in ' + ea + ')',    'bpmFilter', c['only-b']) +
    chip('renamed', 'chip-diff',   'Renamed',        'bpmFilter', c.renamed) +
    chip('match',   'chip-match',  'Match',          'bpmFilter', c.match);
  let w = document.getElementById('bpmWarn');
  if (!w) {
    w = document.createElement('div'); w.id = 'bpmWarn';
    const sum = document.getElementById('bpmSummary'); sum.parentNode.insertBefore(w, sum);
  }
  w.innerHTML = (BPM_DATA.warnings || []).map(t => \`<div class="err-banner">\${esc(t)}</div>\`).join('');
  document.getElementById('bpmBadge').textContent = BPM_DATA.total;
}

function bpmDirVisible(d, q) {
  const e = d.a || d.b;
  if (BPM_FILTER !== 'all' && d.status !== BPM_FILTER) return false;
  if (document.getElementById('bpmHideDisabled')?.checked && !((d.a && d.a.IsEnabled) || (d.b && d.b.IsEnabled))) return false;
  if (document.getElementById('bpmCodeOnly')?.checked && !(d.fields ? !d.fields.Code.same : !!e.code)) return false;
  if (q && !(String(e.Name).toLowerCase().includes(q) || String(e.BpMethodCode).toLowerCase().includes(q)
      || (d.renamedTo || '').toLowerCase().includes(q))) return false;
  return true;
}

function bpmVisibleServices() {
  const q = (document.getElementById('bpmSearch').value || '').toLowerCase().trim();
  const src = document.getElementById('bpmSource')?.value || '';
  const out = [];
  for (const s of BPM_DATA.services) {
    if (src && s.source !== src) continue;
    const svcHit = q && s.businessObject.toLowerCase().includes(q);
    const methods = s.methods.map(m => ({ m, dirs: m.dirs.filter(d => bpmDirVisible(d, svcHit ? '' : q)) }))
      .filter(x => x.dirs.length);
    if (methods.length) out.push({ s, methods });
  }
  return out;
}

function bpmApply() {
  if (!BPM_DATA) return;
  const vis = bpmVisibleServices();
  document.getElementById('bpmList').innerHTML = vis.length
    ? vis.map(({ s, methods }) => {
        const delta = methods.reduce((n, x) => n + x.dirs.filter(d => d.status !== 'match').length, 0);
        const cls = delta ? 's-diff' : 's-match';
        return \`<div class="list-item \${cls} \${s.svcKey === BPM_SEL ? 'active' : ''}" data-key="\${esc(s.svcKey)}" onclick="bpmSelect('\${jsAttr(s.svcKey)}')">
          <div class="list-dot"></div>
          <span class="list-name" title="\${esc(s.systemCode + '.' + s.businessObject)}">\${esc(s.businessObject)}</span>
          \${s.source === 'DB' ? '<span class="list-delta">DATA</span>' : s.source === 'DQ' ? '<span class="list-delta">UBAQ</span>' : ''}
          \${delta ? \`<span class="list-delta">\${delta} diff</span>\` : ''}
          <span class="list-badge">\${delta ? 'DIFF' : 'MATCH'}</span>
        </div>\`;
      }).join('')
    : '<div class="no-results">No directives match</div>';
  if (BPM_SEL) {
    const hit = vis.find(x => x.s.svcKey === BPM_SEL);
    if (hit) renderBpmDetail(hit.s, hit.methods);
    else document.getElementById('bpmDetail').innerHTML = '<div class="empty-state"><span>Select a service</span></div>';
  }
}

function bpmSelect(svcKey) {
  BPM_SEL = svcKey;
  document.querySelectorAll('#bpmList .list-item').forEach(el => el.classList.toggle('active', el.dataset.key === svcKey));
  const hit = bpmVisibleServices().find(x => x.s.svcKey === svcKey);
  if (hit) renderBpmDetail(hit.s, hit.methods);
}

function renderBpmDetail(svc, methods) {
  const ea = LAST_RUN.profileA, eb = LAST_RUN.profileB;
  const n = methods.reduce((k, x) => k + x.dirs.length, 0);
  let html = \`<div class="detail-hdr">
    <div class="detail-title">\${esc(svc.businessObject)}</div>
    <div class="detail-meta">
      <span>\${esc(svc.systemCode)}</span>
      <span>\${svc.source === 'DB' ? 'Data directives' : svc.source === 'DQ' ? 'UBAQ directives' : 'Method directives'}</span>
      <span>| \${methods.length} method\${methods.length !== 1 ? 's' : ''} \xB7 \${n} directive\${n !== 1 ? 's' : ''} shown</span>
    </div>
  </div><div class="fn-section">\`;
  for (const { m, dirs } of methods) {
    const side = !m.inA ? \` \${tag('method added in ' + eb)}\` : !m.inB ? \` \${tag('method deleted in ' + eb)}\` : '';
    html += \`<div class="section-lbl">\${esc(m.methodName)}<span style="opacity:.5;font-weight:400;letter-spacing:0;text-transform:none"> \xB7 \${esc(m.methodCode)}</span>\${side}</div>\`;
    for (const d of dirs) html += renderBpmDirRow(d, ea, eb);
  }
  html += '</div>';
  document.getElementById('bpmDetail').innerHTML = html;
}

function renderBpmDirRow(d, ea, eb) {
  const e = d.a || d.b;
  const id = 'bpm_' + safeId(d.key);
  const sb = { match: 'MATCH', diff: 'DIFF', renamed: 'RENAMED', 'only-a': 'DELETED', 'only-b': 'ADDED' };
  const bc = { ...STATUS_COLOR, 'only-a': LY_COLOR['only-a'], 'only-b': LY_COLOR['only-b'] };
  const changed = d.fields ? Object.entries(d.fields).filter(([k, v]) => k !== 'hasDiff' && v && !v.same && !v.infoOnly).map(([k]) => k) : [];
  const tags = [];
  if (d.a && d.b && d.a.IsEnabled !== d.b.IsEnabled) tags.push(tag('enabled ' + (d.a.IsEnabled ? ea : eb) + ' only', 'warn'));
  else if (!e.IsEnabled) tags.push(tag('disabled'));
  if (e.DirectiveGroup) tags.push(tag(e.DirectiveGroup));
  if (d.fields && !d.fields.Format.same) tags.push(tag('xaml vs json, normalized', 'warn'));
  else if (e.origFormat === 'json') tags.push(tag('json'));
  if (d.layoutDiff) tags.push(tag('layout changed'));
  const name = d.status === 'renamed' ? \`\${esc(d.a.Name)} -> \${esc(d.renamedTo)}\` : esc(e.Name);
  const hasCode = !!((d.a && d.a.code) || (d.b && d.b.code));
  return \`<div class="fn-row" id="\${id}">
    <div class="fn-row-hdr" onclick="bpmToggle('\${jsAttr(d.key)}')">
      <span class="fn-badge" style="background:\${bc[d.status]}22;color:\${bc[d.status]}">\${esc(sb[d.status])}</span>
      <span class="fn-name">\${name} <span style="opacity:.5;font-size:10px">[\${esc(d.typeLabel)}]</span>\${tags.join('')}</span>
      \${changed.length ? \`<span class="fn-changed">\${esc(changed.join(', '))}</span>\` : ''}
      <button class="open-diff-btn" title="Widgets + code, canonical" onclick="event.stopPropagation();openBpmDirDiff('\${jsAttr(d.key)}','text')">Diff</button>
      \${hasCode ? \`<button class="open-diff-btn" title="Custom code blocks only" onclick="event.stopPropagation();openBpmDirDiff('\${jsAttr(d.key)}','code')">Code</button>\` : ''}
      <button class="open-diff-btn" title="Stored body as saved (XAML or Kinetic JSON)" onclick="event.stopPropagation();openBpmRawDiff('\${jsAttr(d.key)}')">\${e.origFormat === 'json' ? 'JSON' : 'XML'}</button>
      <span class="chevron"></span>
    </div>
    <div class="fn-body" data-filled="0"></div>
  </div>\`;
}

function bpmToggle(key) {
  const row = document.getElementById('bpm_' + safeId(key));
  if (!row) return;
  row.classList.toggle('open');
  const body = row.querySelector('.fn-body');
  if (body.dataset.filled === '1') return;
  body.dataset.filled = '1';
  body.innerHTML = renderBpmDirBody(BPM_INDEX.get(key), LAST_RUN.profileA, LAST_RUN.profileB);
}

function renderBpmDirBody(d, ea, eb) {
  if (!d) return '';
  const fid = safeId(d.key);
  const tabs = [], panes = [];
  const add = (name, label, html) => {
    const first = !tabs.length;
    tabs.push(\`<button class="tab\${first ? ' active' : ''}" onclick="switchFnTab(this,'\${fid}','\${name}')">\${label}</button>\`);
    panes.push(\`<div class="pane\${first ? ' active' : ''}" data-fn="\${fid}" data-tab="\${name}">\${html}</div>\`);
  };
  if (d.status === 'only-a' || d.status === 'only-b') {
    const e = d.a || d.b, env = d.status === 'only-a' ? ea : eb;
    add('f', 'Flow', bpmFlowHtml(d, ea, eb));
    add('w', 'Widgets', \`<div class="only-info">\${d.status === 'only-a' ? 'DELETED: in ' + esc(ea) + ' (control), missing from ' + esc(eb) : 'ADDED: in ' + esc(eb) + ', not in ' + esc(ea) + ' (control)'}</div>\` + pre(e.text));
    if (e.code) add('c', 'Code', pre(e.code));
    if (e.layout) add('l', 'Layout', pre(e.layout, true));
    return \`<div class="tabs">\${tabs.join('')}</div>\${panes.join('')}\`;
  }
  const f = d.fields || {};
  const mark = k => (f[k] && !f[k].same ? ' *' : '');
  add('f', 'Flow' + mark('Widgets'), bpmFlowHtml(d, ea, eb));
  add('w', 'Widgets' + mark('Widgets'), f.Widgets && f.Widgets.same ? pre(d.a.text, true) : sideBySide(d.a.text || '', d.b.text || '', ea, eb));
  if (d.a.code || d.b.code) add('c', 'Code' + mark('Code'), f.Code && f.Code.same ? pre(d.a.code, true) : sideBySide(d.a.code || '', d.b.code || '', ea, eb));
  add('l', 'Layout' + (d.layoutDiff ? ' *' : ''), d.layoutDiff ? sideBySide(d.a.layout || '', d.b.layout || '', ea, eb) : pre(d.a.layout, true));
  const rows = ['DirectiveType', 'IsEnabled', 'Order', 'DirectiveGroup', 'MethodDisabled', 'Format'].map(k => {
    const x = f[k]; if (!x) return '';
    return \`<tr \${!x.same ? 'class="changed"' : ''}><td>\${k}</td><td class="\${x.same ? 'vs' : 'va'}">\${esc(x.a || '\u2014')}</td><td class="\${x.same ? 'vs' : 'vb'}">\${esc(x.b || '\u2014')}</td></tr>\`;
  }).join('') + \`<tr><td>DirectiveID</td><td>\${esc(d.a.DirectiveID)}</td><td>\${esc(d.b.DirectiveID)}</td></tr>\`;
  const note = d.a.normalized || d.b.normalized ? '<div class="only-info">Stored formats differ \u2014 both sides loaded through GetKineticDirective so they compare like-for-like.</div>' : '';
  const meta = ['DirectiveType', 'IsEnabled', 'Order', 'DirectiveGroup', 'MethodDisabled'].some(k => f[k] && !f[k].same);
  add('m', 'Settings' + (meta ? ' *' : ''), note + \`<table class="meta-tbl"><thead><tr><th>Field</th><th>A (control) \${esc(ea)}</th><th>B \${esc(eb)}</th></tr></thead><tbody>\${rows}</tbody></table>\`);
  return \`<div class="tabs">\${tabs.join('')}</div>\${panes.join('')}\`;
}

function openBpmRawDiff(key) {
  const d = BPM_INDEX.get(key); if (!d) return;
  vscode.postMessage({ command: 'openBpmRaw', keyA: d.a && d.a.key, keyB: d.b && d.b.key,
    name: (d.a || d.b).Name, labelA: LAST_RUN.profileA, labelB: LAST_RUN.profileB });
}

function openBpmDirDiff(key, which) {
  const d = BPM_INDEX.get(key); if (!d) return;
  const e = d.a || d.b;
  const safe = String(e.Name).replace(/[^a-zA-Z0-9._-]/g, '_');
  sendDiff((d.a && d.a[which]) || '', (d.b && d.b[which]) || '', safe + (which === 'code' ? '.cs' : '.bpm.txt'),
    LAST_RUN.profileA, LAST_RUN.profileB, e.Source + '_' + e.BpMethodCode + '_' + e.DirectiveType);
}

// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
// LAYERS TAB
// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550

let LAYER_SECTIONS = {}; // appId::layerKey -> { sections, wireA, wireB }

window.addEventListener('message', ({ data: msg }) => {
  if (msg.command === 'layerSectionsReady') {
    LAYER_SECTIONS[msg.appId + '::' + msg.layerKey] = { sections: msg.sections, wireA: msg.wireA, wireB: msg.wireB };
  } else if (msg.command === 'compareStarted') {
    LAYER_SECTIONS = {};
  }
});

function lyFilter(f, el) {
  LY_FILTER = f;
  document.querySelectorAll('[data-chip="lyFilter"]').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  layersApply();
}

function renderLayersSummary() {
  const c = LY_DATA.counts;
  document.getElementById('layersSummary').innerHTML =
    chip('all',           'chip-all',    'All',                                    'lyFilter', LY_DATA.total) +
    chip('layers-differ', 'chip-diff',   'Layers differ',                          'lyFilter', c['layers-differ']) +
    chip('only-a',        'chip-only-a', 'Deleted app (not in ' + esc(LAST_RUN.profileB) + ')', 'lyFilter', c['only-a']) +
    chip('only-b',        'chip-only-b', 'Added app (not in ' + esc(LAST_RUN.profileA) + ')',   'lyFilter', c['only-b']) +
    chip('in-both',       'chip-match',  'Same layer set',                         'lyFilter', c['in-both']);
}

function layersApply() {
  if (!LY_DATA) return;
  const q = (document.getElementById('layersSearch').value || '').toLowerCase().trim();
  const items = LY_DATA.apps.filter(a => (LY_FILTER === 'all' || a.status === LY_FILTER)
    && (!q || a.id.toLowerCase().includes(q) || a.layers.some(l => l.key.toLowerCase().includes(q))));
  const cls = { 'only-a': 's-only-a', 'only-b': 's-only-b', 'layers-differ': 's-diff', 'in-both': 's-in-both' };
  const badge = a => a.status === 'only-a' ? 'DELETED' : a.status === 'only-b' ? 'ADDED' : a.status === 'layers-differ' ? 'DIFF' : 'BOTH';
  document.getElementById('layersList').innerHTML = items.length
    ? items.map(a => \`<div class="list-item \${cls[a.status]} \${a.id === LY_SEL ? 'active' : ''}" data-key="\${esc(a.id)}" onclick="layersSelect('\${jsAttr(a.id)}')">
        <div class="list-dot"></div>
        <span class="list-name" title="\${esc(a.id)}">\${esc(a.id)}</span>
        <span class="list-delta">\${a.layerDelta ? a.layerDelta + ' diff' : a.layerCount + ' layers'}</span>
        <span class="list-badge">\${esc(badge(a))}</span>
      </div>\`).join('')
    : '<div class="no-results">No apps match</div>';
}

function layersSelect(appId) {
  LY_SEL = appId;
  document.querySelectorAll('#layersList .list-item').forEach(el => el.classList.toggle('active', el.dataset.key === appId));
  renderLayerList(appId);
}

function renderLayerList(appId) {
  const app = LY_DATA && LY_DATA.apps.find(a => a.id === appId);
  if (!app) return;
  const ea = LAST_RUN.profileA, eb = LAST_RUN.profileB;
  for (const r of app.layers) {
    if (r.lA) LAYER_OBJECTS[appId + '::' + r.key + '::a'] = r.lA; else delete LAYER_OBJECTS[appId + '::' + r.key + '::a'];
    if (r.lB) LAYER_OBJECTS[appId + '::' + r.key + '::b'] = r.lB; else delete LAYER_OBJECTS[appId + '::' + r.key + '::b'];
  }
  const nA = app.layers.filter(r => r.lA).length, nB = app.layers.filter(r => r.lB).length;
  let html = \`<div class="detail-hdr">
    <div style="font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--vscode-descriptionForeground);margin-bottom:4px">\${esc(app.subType || 'App')}\${app.systemApp ? ' \xB7 Epicor app' : ' \xB7 custom app'}</div>
    <div class="detail-title" title="\${esc(appId)}">\${esc(appId)}</div>
    <div class="detail-meta">
      <span>A (control) \${esc(ea)}: \${nA} custom layer\${nA !== 1 ? 's' : ''}</span>
      <span>B \${esc(eb)}: \${nB} custom layer\${nB !== 1 ? 's' : ''}</span>
    </div>
  </div><div class="fn-section">\`;
  const groups = [['only-a', 'Deleted (in ' + ea + ', missing from ' + eb + ')', ''], ['only-b', 'Added (in ' + eb + ', not in ' + ea + ')', ''], ['in-both', 'In both', '']];
  for (const [st, label, color] of groups) {
    const rows = app.layers.filter(r => r.status === st);
    if (!rows.length) continue;
    html += \`<div class="section-lbl"\${color ? \` style="color:\${color}"\` : ''}>\${esc(label)} (\${rows.length})</div>\`;
    for (const r of rows) html += renderLayerRow(r, appId, ea, eb);
  }
  html += '</div>';
  document.getElementById('layersDetail').innerHTML = html;
}

function layerStamp(l) { return l ? \`\${(l.LastUpdated || '').slice(0, 10)}\${l.LastUpdatedBy ? ' \xB7 ' + l.LastUpdatedBy : ''}\` : '\u2014'; }

function renderLayerRow(row, appId, ea, eb) {
  const { key, lA, lB, status } = row;
  const rid = 'lr_' + safeId(appId + '_' + key), rbid = 'lrb_' + safeId(appId + '_' + key);
  const sb = LY_WORD;
  const meta = lA || lB;
  const tags = [];
  if (meta.DeviceType && meta.DeviceType !== 'Desktop') tags.push(tag(meta.DeviceType));
  const scope = l => (l.Company ? l.Company : 'all companies');
  if (row.companyDiffers) tags.push(tag('company: ' + ea + ' ' + scope(lA) + ' / ' + eb + ' ' + scope(lB), 'warn'));
  else if (meta.Company) tags.push(tag(meta.Company));
  if (row.publishDiffers) tags.push(tag('unpublished in ' + (lA.IsPublished === false ? ea : eb), 'warn'));
  else if ((lA && lA.IsPublished === false) || (lB && lB.IsPublished === false)) tags.push(tag('unpublished'));
  const stamp = lA && lB
    ? \`<span class="fn-changed" \${row.updatedDiffers ? 'style="color:var(--c-diff)"' : ''} title="Last updated">\${esc(ea)} \${esc(layerStamp(lA))} | \${esc(eb)} \${esc(layerStamp(lB))}</span>\`
    : \`<span class="fn-changed">\${esc(layerStamp(meta))}</span>\`;
  const diffBtn = (lA && lB)
    ? \`<button class="open-diff-btn" title="Open full merged JSON in VS Code diff" onclick="event.stopPropagation();openLayerDiff('\${jsAttr(appId)}','\${jsAttr(key)}')">Diff</button>\` : '';
  return \`<div class="fn-row" id="\${rid}">
    <div class="fn-row-hdr" onclick="toggleFn('\${rid}');loadLayerContent('\${jsAttr(appId)}','\${jsAttr(key)}')">
      <span class="fn-badge" style="background:\${LY_COLOR[status]}22;color:\${LY_COLOR[status]}">\${esc(sb[status])}</span>
      <span class="fn-name">\${esc(key)}\${tags.join('')}</span>
      \${stamp}
      \${diffBtn}
      <span class="chevron"></span>
    </div>
    <div class="fn-body" id="\${rbid}">\${renderLayerRowBody(appId + '::' + key, !!lA, !!lB, ea, eb)}</div>
  </div>\`;
}

function loadLayerContent(appId, layerKey) {
  const ck = appId + '::' + layerKey;
  const cached = LAYER_CONTENT_CACHE[ck];
  if (cached && !cached.error) return;
  LAYER_CONTENT_CACHE[ck] = { loading: true };
  const layerA = LAYER_OBJECTS[ck + '::a'] || null, layerB = LAYER_OBJECTS[ck + '::b'] || null;
  vscode.postMessage({ command: 'fetchLayerContent', appId, layerKey, layerA, layerB, ...LAST_RUN });
}

function openLayerDiff(appId, layerKey) {
  const c = LAYER_CONTENT_CACHE[appId + '::' + layerKey];
  if (c && !c.loading && !c.error) {
    sendDiff(c.normA || '', c.normB || '', layerKey.replace(/[^a-zA-Z0-9._-]/g, '_') + '.json', LAST_RUN.profileA, LAST_RUN.profileB, appId);
    return;
  }
  PENDING_DIFF = { appId, layerKey };
  setStatus('Loading layer content for diff\u2026');
  loadLayerContent(appId, layerKey);
}

function renderLayerRowBody(ck, inA, inB, ea, eb) {
  const c = LAYER_CONTENT_CACHE[ck];
  if (!c) return '<div class="only-info">Click row to load\u2026</div>';
  if (c.loading) return '<div class="only-info">Loading\u2026</div>';
  if (c.error) return \`<div class="only-info" style="color:var(--c-only-a)">Error: \${esc(c.error)}</div>\`;
  const sec = LAYER_SECTIONS[ck];
  const fid = safeId(ck);
  const totals = { added: 0, removed: 0, changed: 0 };
  for (const s of (sec ? sec.sections : [])) { totals.added += s.counts.added; totals.removed += s.counts.removed; totals.changed += s.counts.changed; }
  const head = c.same
    ? '<div class="only-info" style="color:var(--c-match)">Identical merged content</div>'
    : \`<div class="only-info">vs \${esc(ea)} (control): \${totals.changed} changed \xB7 \${totals.removed} deleted \xB7 \${totals.added} added</div>\`;
  return \`<div class="tabs">
      <button class="tab active" onclick="switchFnTab(this,'\${fid}','chg')">Changes</button>
      <button class="tab" onclick="switchFnTab(this,'\${fid}','wf');lyWireInit('\${jsAttr(ck)}')">Preview</button>
      <button class="tab" onclick="switchFnTab(this,'\${fid}','json');lyJsonInit('\${jsAttr(ck)}')">Full JSON</button>
    </div>
    <div class="pane active" data-fn="\${fid}" data-tab="chg">\${head}\${sec ? lySectionsHtml(ck, ea, eb) : ''}</div>
    <div class="pane" data-fn="\${fid}" data-tab="wf"><div id="wf_\${fid}" class="only-info">Loading preview\u2026</div></div>
    <div class="pane" data-fn="\${fid}" data-tab="json"><div id="js_\${fid}" class="only-info">Rendering\u2026</div></div>\`;
}

function lyItemRowHtml(ck, si, ii, it, lbl, ea, eb) {
  const id = 'lyi_' + safeId(ck) + '_' + si + '_' + ii;
  const shortKey = String(it.key).split(' / ').slice(1).join(' / ') || it.key;
  return \`<div class="fn-row" id="\${id}">
    <div class="fn-row-hdr" onclick="lyItemToggle('\${jsAttr(ck)}',\${si},\${ii})">
      <span class="fn-badge" style="background:\${LY_COLOR[it.status]}22;color:\${LY_COLOR[it.status]}">\${esc(lbl[it.status])}</span>
      <span class="fn-name">\${esc(it.label)} <span style="opacity:.5;font-size:10px">\${esc(shortKey)}</span></span>
      \${(it.fields || []).some(f => /(^|\\.)epBinding$/i.test(f.path)) ? \`<span class="tag warn">binding changed</span>\` : ''}
      \${it.fieldCount ? \`<span class="fn-changed">\${it.structural ? 'children only' : it.fieldCount + ' field' + (it.fieldCount !== 1 ? 's' : '')}</span>\` : ''}
      <button class="open-diff-btn" onclick="event.stopPropagation();lyItemDiff('\${jsAttr(ck)}',\${si},\${ii})">Diff</button>
      <span class="chevron"></span>
    </div>
    <div class="fn-body" data-filled="0"></div>
  </div>\`;
}

const LY_PAGE_SECTIONS = new Set(['Layout', 'Pages']);

function lyCountNodes(roots) { let n = 0; const w = a => { for (const x of a || []) { n++; w(x.children); } }; w(roots); return n; }

function lySectionsHtml(ck, ea, eb) {
  const sec = LAYER_SECTIONS[ck];
  const inA = !!LAYER_OBJECTS[ck + '::a'], inB = !!LAYER_OBJECTS[ck + '::b'];
  let html = \`<table class="meta-tbl"><thead><tr><th>Section</th><th>changed</th><th>deleted</th><th>added</th><th>same</th></tr></thead><tbody>\`;
  for (const s of sec.sections) {
    const any = s.counts.changed + s.counts.added + s.counts.removed;
    html += \`<tr \${any ? 'class="changed"' : ''}><td>\${esc(s.name)}</td><td>\${s.counts.changed}</td><td>\${s.counts.removed}</td><td>\${s.counts.added}</td><td>\${s.counts.same}</td></tr>\`;
  }
  html += '</tbody></table>';

  // One-sided layer: nothing to pair up \u2014 list its pages, not every component.
  if (!inA || !inB) {
    const pages = (inA ? sec.wireA : sec.wireB) || [];
    html += \`<div class="only-info">\${inA ? 'DELETED: layer is in ' + esc(ea) + ' (control) but missing from ' + esc(eb) : 'ADDED: layer is in ' + esc(eb) + ' but not in ' + esc(ea) + ' (control)'} - see Preview / Full JSON for its content.</div>\`;
    html += \`<table class="meta-tbl"><thead><tr><th>Page</th><th>Caption</th><th>Components</th></tr></thead><tbody>\${
      pages.map(p => \`<tr><td>\${esc(p.key)}</td><td>\${esc(p.caption)}</td><td>\${lyCountNodes(p.roots)}</td></tr>\`).join('')}</tbody></table>\`;
    return html;
  }

  const lbl = LY_WORD;
  sec.sections.forEach((s, si) => {
    if (!s.items.length) return;
    html += \`<div class="section-lbl" style="margin-top:10px">\${esc(s.name)} (\${s.items.length})</div>\`;
    if (!LY_PAGE_SECTIONS.has(s.name)) {
      s.items.forEach((it, ii) => { html += lyItemRowHtml(ck, si, ii, it, lbl, ea, eb); });
      return;
    }
    // Group component items under their page; rows render when a page opens.
    const groups = new Map();
    s.items.forEach((it, ii) => {
      const page = String(it.key).split(' / ')[0];
      if (!groups.has(page)) groups.set(page, []);
      groups.get(page).push(ii);
    });
    let gi = 0;
    for (const [page, idx] of groups) {
      const c = { changed: 0, 'only-a': 0, 'only-b': 0 };
      for (const ii of idx) c[s.items[ii].status]++;
      const gid = 'lyg_' + safeId(ck) + '_' + si + '_' + (gi++);
      const parts = [];
      if (c.changed) parts.push(c.changed + ' changed');
      if (c['only-a']) parts.push(c['only-a'] + ' deleted');
      if (c['only-b']) parts.push(c['only-b'] + ' added');
      html += \`<div class="fn-row ly-group" id="\${gid}" data-ck="\${esc(ck)}" data-si="\${si}" data-idx="\${idx.join(',')}">
        <div class="fn-row-hdr" onclick="lyGroupToggle('\${gid}')">
          <span class="fn-name"><b>\${esc(page)}</b></span>
          <span class="fn-changed">\${esc(parts.join(' | '))}</span>
          <span class="chevron"></span>
        </div>
        <div class="fn-body" data-filled="0" style="padding:0 0 4px 14px"></div>
      </div>\`;
    }
  });
  return html;
}

function lyGroupToggle(gid) {
  const row = document.getElementById(gid);
  if (!row) return;
  row.classList.toggle('open');
  const body = row.querySelector('.fn-body');
  if (body.dataset.filled === '1') return;
  body.dataset.filled = '1';
  const ck = row.dataset.ck, si = +row.dataset.si, sec = LAYER_SECTIONS[ck];
  const ea = LAST_RUN.profileA, eb = LAST_RUN.profileB, lbl = LY_WORD;
  body.innerHTML = row.dataset.idx.split(',').map(Number)
    .map(ii => lyItemRowHtml(ck, si, ii, sec.sections[si].items[ii], lbl, ea, eb)).join('');
}

function lyItem(ck, si, ii) { const s = LAYER_SECTIONS[ck]; return s && s.sections[si] && s.sections[si].items[ii]; }

function lyItemToggle(ck, si, ii) {
  const row = document.getElementById('lyi_' + safeId(ck) + '_' + si + '_' + ii);
  if (!row) return;
  row.classList.toggle('open');
  const body = row.querySelector('.fn-body');
  if (body.dataset.filled === '1') return;
  body.dataset.filled = '1';
  const it = lyItem(ck, si, ii), ea = LAST_RUN.profileA, eb = LAST_RUN.profileB;
  if (it.status !== 'changed') { body.innerHTML = pre(it.a || it.b); return; }
  const rows = it.fields.map(f => \`<tr class="changed"><td>\${esc(f.path)}</td><td class="va">\${esc(f.a ?? '\u2014')}</td><td class="vb">\${esc(f.b ?? '\u2014')}</td></tr>\`).join('');
  const more = it.fieldCount > it.fields.length ? \`<div class="only-info">\${it.fieldCount - it.fields.length} more \u2014 use Diff</div>\` : '';
  body.innerHTML = \`<table class="meta-tbl"><thead><tr><th>Path</th><th>A (control) \${esc(ea)}</th><th>B \${esc(eb)}</th></tr></thead><tbody>\${rows}</tbody></table>\${more}\`;
}

function lyItemDiff(ck, si, ii) {
  const it = lyItem(ck, si, ii); if (!it) return;
  const name = String(it.key).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) + '.json';
  sendDiff(it.a || '', it.b || '', name, LAST_RUN.profileA, LAST_RUN.profileB, ck);
}

function lyJsonInit(ck) {
  const el = document.getElementById('js_' + safeId(ck));
  if (!el || el.dataset.done) return;
  el.dataset.done = '1';
  const c = LAYER_CONTENT_CACHE[ck];
  if (!c || c.loading || c.error) { el.textContent = 'Not loaded'; return; }
  el.className = '';
  el.innerHTML = sideBySide(c.normA || '', c.normB || '', LAST_RUN.profileA, LAST_RUN.profileB);
}

// \u2500\u2500 Wireframe \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

// A (left) is the control: only-a = deleted in B, only-b = added in B.
// Value: { st: 'changed'|'deleted'|'added'|'struct', fields: [changed paths] }.
function lyStatusMap(ck) {
  const m = {};
  const sec = LAYER_SECTIONS[ck];
  const st = { changed: 'changed', 'only-a': 'deleted', 'only-b': 'added' };
  for (const s of (sec ? sec.sections : [])) {
    if (s.name !== 'Pages' && s.name !== 'Layout') continue;
    for (const it of s.items) {
      m[it.key] = { st: it.status === 'changed' && it.structural ? 'struct' : st[it.status],
        fields: (it.fields || []).filter(f => !f.path.includes('@child')).map(f => f.path) };
    }
  }
  return m;
}

// Layers tab vocabulary/colours (A = control).
const LY_WORD = { changed: 'CHANGED', 'only-a': 'DELETED', 'only-b': 'ADDED', 'in-both': 'BOTH' };
const LY_COLOR = { changed: '#d9a400', 'only-a': '#e5534b', 'only-b': 'var(--c-match)', 'in-both': 'var(--vscode-descriptionForeground)' };

// \u2500\u2500 Kinetic-style preview \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Re-draws the layer's component tree the way Kinetic lays it out: metafx-div
// rows of metafx-col columns (flexBasis), panel cards with header controls,
// grids with their real columns, tab strips that switch pages, floating-label
// inputs. Light canvas regardless of the VS Code theme. Diff status is drawn
// as an outline on top of each component.

let LY_VIEW = {};   // ck -> 'both' | 'a' | 'b'
let LY_PAGE = {};   // ck -> current page key
let LY_TAB = {};    // ck::tabstripKey -> selected page
// Bindings and hidden components are shown. Differences: only the changed
// control gets a yellow border, on the B side (A is the control); controls
// deleted in B keep a dashed yellow border on the A side. No tints.
const LY_OPTS = { diff: true, bind: true, hidden: true };

const KIN_ICON = {
  search: '<svg viewBox="0 0 16 16" class="kin-ic"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.4 10.4 14 14" stroke="currentColor" stroke-width="1.6"/></svg>',
  combo: '<svg viewBox="0 0 16 16" class="kin-ic"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  date: '<svg viewBox="0 0 16 16" class="kin-ic"><rect x="2.5" y="3.5" width="11" height="10" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" stroke-width="1.3"/></svg>',
  time: '<svg viewBox="0 0 16 16" class="kin-ic"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 5v3.3l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
  chev: '<svg viewBox="0 0 16 16" class="kin-ic"><path d="M5 10l3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  more: '<svg viewBox="0 0 16 16" class="kin-ic"><circle cx="8" cy="3.5" r="1.3" fill="currentColor"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="8" cy="12.5" r="1.3" fill="currentColor"/></svg>',
  full: '<svg viewBox="0 0 16 16" class="kin-ic"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
  plus: '<svg viewBox="0 0 16 16" class="kin-ic"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6"/></svg>',
  prev: '<svg viewBox="0 0 16 16" class="kin-ic"><path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  next: '<svg viewBox="0 0 16 16" class="kin-ic"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
};

const KIN_FIELD = {
  'erp-text-box': 'text', 'ep-text-box': 'text', 'ep-masked-text-box': 'text', 'erp-part-rev-desc': 'partrev',
  'erp-numeric-box': 'number', 'ep-numeric-box': 'number', 'erp-currency-box': 'currency', 'erp-currency-child-box': 'currency',
  'erp-date-picker': 'date', 'ep-date-picker': 'date', 'ep-date-time-picker': 'date', 'erp-time-picker': 'time', 'ep-time-picker': 'time',
  'erp-combo-box': 'combo', 'ep-combo-box': 'combo', 'erp-link-combo-box': 'combo', 'ep-dropdown': 'combo', 'ep-multi-select': 'combo',
  'erp-currency-selector': 'combo', 'erp-printer-selector': 'combo', 'erp-gl-account-editor': 'text', 'erp-gl-multibook-account-editor': 'text',
  'erp-text-area': 'area', 'ep-text-area': 'area', 'erp-rich-text-editor': 'area', 'ep-rich-text-editor': 'area', 'erp-qty-uom': 'qtyuom',
  'erp-file-box': 'text', 'erp-server-file-box': 'text', 'erp-server-folder-box': 'text', 'erp-token-date': 'date',
};

function kinStatus(n, cx) {
  const e = cx.sm[n.key];
  if (!e || e.st === 'struct') return null;
  if (cx.side === 'b' && (e.st === 'changed' || e.st === 'added')) return e;
  if (cx.side === 'a' && e.st === 'deleted') return e;
  return null;
}

function kinStatusCls(n, cx) {
  const e = kinStatus(n, cx);
  return !e ? '' : e.st === 'deleted' ? ' kin-del' : ' kin-ch';
}

function kinWrapAttrs(n, cx, extraCls) {
  const p = n.props || {};
  const hid = p.hidden === true || p.hidden === 'true';
  const e = kinStatus(n, cx);
  const what = !e ? '' : e.st === 'added' ? ' | ADDED in B' : e.st === 'deleted' ? ' | DELETED in B'
    : ' | CHANGED: ' + e.fields.slice(0, 8).map(f => f.replace(/^model\\./, '')).join(', ') + (e.fields.length > 8 ? ', ...' : '');
  const tip = n.type + ' | ' + n.id + (n.binding ? ' | ' + n.binding : '') + (hid ? ' | hidden' : '') + what;
  return \`class="\${extraCls}\${kinStatusCls(n, cx)}\${hid ? ' kin-hidden' : ''}" title="\${esc(tip)}"\`;
}

function kinField(n, cx, kind) {
  const p = n.props || {};
  const label = p.labelText || n.label || n.id;
  const ro = p.readonly === true || p.disabled === true;
  const value = n.binding && LY_OPTS.bind ? \`<span class="kin-bind">\${esc(n.binding)}</span>\` : '';
  const right = kind === 'number' ? '<span class="kin-num">0</span>' : kind === 'currency' ? '<span class="kin-num">0.00</span>' : '';
  let icon = '';
  if (kind === 'combo') icon = KIN_ICON.combo;
  else if (kind === 'date') icon = KIN_ICON.date;
  else if (kind === 'time') icon = KIN_ICON.time;
  else if (p.isKeyField === true || p.enableSearch === true) icon = KIN_ICON.search;
  const req = p.required === true ? '<span class="kin-req">*</span>' : '';
  const box = (lbl, val, ic, cls) => \`<div class="kin-input\${cls || ''}\${ro ? ' kin-ro' : ''}"><div class="kin-flabel">\${esc(lbl)}\${req}</div><div class="kin-val">\${val}</div>\${ic ? \`<div class="kin-icon">\${ic}</div>\` : ''}</div>\`;
  if (kind === 'partrev') {
    return \`<div \${kinWrapAttrs(n, cx, 'kin-field kin-multi')}>\${box('Part', value, KIN_ICON.search)}\${box('Rev', '', KIN_ICON.combo, ' kin-narrow')}\${box('Description', '', '')}</div>\`;
  }
  if (kind === 'qtyuom') {
    return \`<div \${kinWrapAttrs(n, cx, 'kin-field kin-multi')}>\${box(label, value + '<span class="kin-num">0</span>', '')}\${box('UOM', '', KIN_ICON.combo, ' kin-narrow')}</div>\`;
  }
  return \`<div \${kinWrapAttrs(n, cx, 'kin-field')}>\${box(label, value + right, icon, kind === 'area' ? ' kin-area' : '')}</div>\`;
}

function kinKids(n, cx, slot) {
  return (n.children || []).filter(c => (c.slot || 'body') === slot).map(c => kinNode(c, cx)).join('');
}

function kinPanelHeader(n, cx, title) {
  const p = n.props || {};
  const collapsed = p.expanded === false;
  return \`<div class="kin-card-hdr"><span class="kin-chev\${collapsed ? ' kin-collapsed' : ''}">\${KIN_ICON.chev}</span>
    <span class="kin-card-title">\${esc(title || '')}</span>
    <span class="kin-card-hdr-items">\${kinKids(n, cx, 'header')}</span></div>\`;
}

function kinFull(p) {
  return p.fullScreenButtonVisible === false ? '' : \`<div class="kin-fullscreen"><span>\${KIN_ICON.full}Full Screen</span></div>\`;
}

function kinGrid(n, cx) {
  const p = n.props || {};
  const cols = (p.gridColumns && p.gridColumns.length ? p.gridColumns : ['(columns from provider)']);
  const head = cols.map(c => \`<th>\${esc(c)}</th>\`).join('');
  const row = cols.map(() => '<td></td>').join('');
  return \`<div class="kin-grid-tools"><span class="kin-tool">\${KIN_ICON.plus}</span><span class="kin-gsearch">\${KIN_ICON.search}<span>Search...</span></span></div>
    <div class="kin-grid-scroll"><table class="kin-grid"><thead><tr><th class="kin-gsel"></th>\${head}</tr></thead>
    <tbody><tr><td class="kin-gsel"></td>\${row}</tr><tr><td class="kin-gsel"></td>\${row}</tr><tr><td class="kin-gsel"></td>\${row}</tr></tbody></table></div>
    \${n.binding && LY_OPTS.bind ? \`<div class="kin-grid-foot">\${esc(n.binding)}</div>\` : ''}\`;
}

function kinNode(n, cx) {
  if (!n || cx.depth > 40) return '';
  cx = { ...cx, depth: cx.depth + 1 };
  const p = n.props || {}, t = n.type;
  if ((p.hidden === true || p.hidden === 'true') && !LY_OPTS.hidden) return '';
  const heading = txt => txt && String(txt).trim() ? \`<div class="kin-group-lbl">\${esc(txt)}</div>\` : '';

  if (t === 'metafx-panel-card' || t === 'ep-panel-card' || t === 'metafx-panel-card-classic' || t === 'ep-group-box') {
    const collapsed = p.expanded === false;
    return \`<div \${kinWrapAttrs(n, cx, 'kin-card' + (collapsed ? ' kin-collapsed-card' : ''))}>\${kinPanelHeader(n, cx, p.title || p.labelText || '')}
      \${collapsed ? '' : \`<div class="kin-card-body">\${kinKids(n, cx, 'body')}\${kinKids(n, cx, 'ext')}</div>\${kinFull(p)}\`}</div>\`;
  }
  if (t === 'metafx-panel-card-grid' || t === 'ep-panel-card-grid' || t === 'erp-grid' || t === 'ep-grid') {
    const collapsed = p.expanded === false;
    return \`<div \${kinWrapAttrs(n, cx, 'kin-card' + (collapsed ? ' kin-collapsed-card' : ''))}>\${kinPanelHeader(n, cx, p.title || p.labelText || '')}
      \${collapsed ? '' : \`<div class="kin-card-body kin-card-grid">\${kinGrid(n, cx)}\${kinKids(n, cx, 'body')}</div>\${kinFull(p)}\`}</div>\`;
  }
  if (t === 'metafx-panel-card-stack' || t === 'ep-panel-card-stack') {
    return \`<div \${kinWrapAttrs(n, cx, 'kin-stack')}>\${kinKids(n, cx, 'body')}</div>\`;
  }
  if (t === 'metafx-div') {
    const kids = (n.children || []).filter(c => c.slot !== 'header');
    const cols = kids.map(c => c.type === 'metafx-col' ? kinNode(c, cx) : \`<div class="kin-col" style="flex-basis:100%;max-width:100%">\${kinNode(c, cx)}</div>\`).join('');
    return \`<div \${kinWrapAttrs(n, cx, 'kin-div')}>\${heading(p.labelText)}<div class="kin-row\${p.orientation === 'horizontal' ? ' kin-horiz' : ''}">\${cols}</div></div>\`;
  }
  if (t === 'metafx-col') {
    const fb = String(p.flexBasis || '100%');
    return \`<div \${kinWrapAttrs(n, cx, 'kin-col')} style="flex-basis:\${esc(fb)};max-width:\${esc(fb)}">\${heading(p.labelText)}\${kinKids(n, cx, 'body')}</div>\`;
  }
  if (t === 'metafx-flex-box' || t === 'ep-flex-box') {
    return \`<div \${kinWrapAttrs(n, cx, 'kin-div')}>\${heading(p.labelText)}<div class="kin-flex">\${kinKids(n, cx, 'body')}</div></div>\`;
  }
  if (t === 'metafx-tabstrip' || t === 'ep-tab-strip') {
    const tabs = p.tabs || [];
    const tk = cx.ck + '::' + n.key;
    const sel = LY_TAB[tk] || (tabs.find(x => x.selected) || tabs[0] || {}).page;
    const bar = tabs.map(tb => \`<span class="kin-tab\${tb.page === sel ? ' kin-tab-on' : ''}" onclick="kinTab('\${jsAttr(cx.ck)}','\${jsAttr(tk)}','\${jsAttr(tb.page)}')">\${esc(tb.title)}</span>\`).join('');
    const page = cx.pages[sel];
    const body = page && !cx.seen.has(sel)
      ? kinPageBody(page, { ...cx, seen: new Set([...cx.seen, sel]) })
      : \`<div class="kin-empty">\${sel ? 'Page ' + esc(sel) + ' not in this environment' : ''}</div>\`;
    return \`<div \${kinWrapAttrs(n, cx, 'kin-tabstrip')}><div class="kin-tabs">\${bar}</div><div class="kin-tab-body">\${body}</div></div>\`;
  }
  if (KIN_FIELD[t]) return kinField(n, cx, KIN_FIELD[t]);
  if (t === 'erp-check-box' || t === 'ep-check-box' || t === 'ep-switch') {
    return \`<div \${kinWrapAttrs(n, cx, 'kin-field kin-check')}><span class="kin-cb\${p.readonly ? ' kin-ro' : ''}"></span><span class="kin-cb-lbl">\${esc(p.labelText || n.label)}</span></div>\`;
  }
  if (t === 'erp-radio-button' || t === 'ep-radio-button') {
    const opts = p.options && p.options.length ? p.options : [p.labelText || n.label];
    return \`<div \${kinWrapAttrs(n, cx, 'kin-field kin-radios')}>\${opts.map((o, i) => \`<span class="kin-radio"><span class="kin-rb\${i === 0 ? ' kin-rb-on' : ''}"></span>\${esc(o)}</span>\`).join('')}</div>\`;
  }
  if (t === 'erp-button' || t === 'ep-button' || t === 'ep-dropdown-button') {
    return \`<span \${kinWrapAttrs(n, cx, 'kin-btn')}>\${esc(p.labelText || n.label)}</span>\`;
  }
  if (t === 'erp-shape') {
    const tone = { 1: 'ok', 2: 'warn', 3: 'err' }[p.status] || 'info';
    return \`<span \${kinWrapAttrs(n, cx, 'kin-shape kin-shape-' + tone)}><span class="kin-shape-lbl">\${esc(p.enabledCaption || p.labelText || n.id)}</span></span>\`;
  }
  if (t === 'erp-tag' || t === 'ep-tag' || t === 'ep-badge' || t === 'ep-status') {
    return \`<span \${kinWrapAttrs(n, cx, 'kin-shape')}><span class="kin-shape-lbl">\${esc(p.trueCaption || p.labelText || n.label)}</span></span>\`;
  }
  if (t === 'ep-label') {
    return \`<div \${kinWrapAttrs(n, cx, 'kin-label')}>\${esc(p.labelText || n.label)}</div>\`;
  }
  if (t === 'ep-row-navigator') {
    return \`<div \${kinWrapAttrs(n, cx, 'kin-field kin-rownav')}><div class="kin-input"><div class="kin-flabel">\${esc(p.labelText || n.label)}</div>
      <div class="kin-val">\${LY_OPTS.bind ? \`<span class="kin-bind">\${esc((p.navColumns || []).join(', ') || n.binding)}</span>\` : ''}</div>
      <div class="kin-icon">\${KIN_ICON.prev}<span class="kin-navtxt">1 of 1</span>\${KIN_ICON.next}</div></div></div>\`;
  }
  // Unknown component: keep its place, show what it is.
  const kids = (n.children || []).map(c => kinNode(c, cx)).join('');
  return \`<div \${kinWrapAttrs(n, cx, 'kin-unknown')}><div class="kin-unknown-lbl">\${esc(n.label || n.id)} <span>\${esc(t)}</span></div>\${kids}</div>\`;
}

function kinPageBody(page, cx) {
  return page.roots.map(r => kinNode(r, cx)).join('') || '<div class="kin-empty">Empty page</div>';
}

function kinTab(ck, tk, page) {
  LY_TAB[tk] = page;
  lyWireRender(ck, LY_PAGE[ck]);
}

function lyWireInit(ck) {
  const el = document.getElementById('wf_' + safeId(ck));
  if (!el || el.dataset.done) return;
  const sec = LAYER_SECTIONS[ck];
  if (!sec) { el.textContent = 'Not loaded'; return; }
  el.dataset.done = '1';
  const sm = lyStatusMap(ck);
  const pageKeys = [...new Set([...(sec.wireA || []).map(p => p.key), ...(sec.wireB || []).map(p => p.key)])];
  const changedPages = new Set(Object.keys(sm).map(k => k.split(' / ')[0]));
  // Main (tab host) first, then pages with changes, then the rest.
  const rank = k => (k === 'Main' ? 0 : changedPages.has(k) ? 1 : 2);
  pageKeys.sort((x, y) => rank(x) - rank(y) || x.localeCompare(y));
  const both = !!LAYER_OBJECTS[ck + '::a'] && !!LAYER_OBJECTS[ck + '::b'];
  LY_VIEW[ck] = LY_VIEW[ck] || (both ? 'both' : (LAYER_OBJECTS[ck + '::a'] ? 'a' : 'b'));
  el.className = '';
  el.innerHTML = \`<div class="wf-bar">Page <select id="wfp_\${safeId(ck)}" onchange="lyWireRender('\${jsAttr(ck)}',this.value)">\${pageKeys.map(k =>
      \`<option value="\${esc(k)}">\${esc(k)}\${changedPages.has(k) ? ' (changed)' : ''}</option>\`).join('')}</select>
      \${both ? \`<span class="kin-viewsw">\${['both', 'a', 'b'].map(v => \`<span class="kin-vs\${LY_VIEW[ck] === v ? ' on' : ''}" data-v="\${v}" onclick="kinView('\${jsAttr(ck)}','\${v}')">\${v === 'both' ? 'Side by side' : esc(v === 'a' ? LAST_RUN.profileA : LAST_RUN.profileB)}</span>\`).join('')}</span>\` : ''}
      <span class="wf-legend"><i class="kin-lg-ch"></i>changed / added in B <i class="kin-lg-del"></i>deleted in B | hover a control for what changed</span></div>
    <div id="wfv_\${safeId(ck)}"></div>\`;
  if (pageKeys.length) lyWireRender(ck, pageKeys[0]);
}

function kinView(ck, v) {
  LY_VIEW[ck] = v;
  document.querySelectorAll('#wf_' + safeId(ck) + ' .kin-vs').forEach(x => x.classList.toggle('on', x.dataset.v === v));
  lyWireRender(ck, LY_PAGE[ck]);
}

function lyWireRender(ck, pageKey) {
  const sec = LAYER_SECTIONS[ck], el = document.getElementById('wfv_' + safeId(ck));
  if (!sec || !el) return;
  LY_PAGE[ck] = pageKey;
  const sel = document.getElementById('wfp_' + safeId(ck)); if (sel && sel.value !== pageKey) sel.value = pageKey;
  const sm = LY_OPTS.diff ? lyStatusMap(ck) : {};
  const col = (pages, label, side) => {
    const map = {}; for (const p of pages || []) map[p.key] = p;
    const p = map[pageKey];
    const cx = { sm, pages: map, ck, depth: 0, seen: new Set([pageKey]), side };
    return \`<div class="kin-col-wrap"><div class="diff-col-hdr kin-side">\${esc(label)}\${p ? ' - ' + esc(p.caption) : ''}</div>
      <div class="kin-canvas">\${p ? kinPageBody(p, cx) : '<div class="kin-empty">Page not in this environment</div>'}</div></div>\`;
  };
  const v = LY_VIEW[ck] || 'both';
  const parts = [];
  if (v === 'both' || v === 'a') parts.push(col(sec.wireA, 'A (control): ' + LAST_RUN.profileA, 'a'));
  if (v === 'both' || v === 'b') parts.push(col(sec.wireB, 'B: ' + LAST_RUN.profileB, 'b'));
  el.innerHTML = \`<div class="\${parts.length > 1 ? 'wf-grid' : 'kin-single'}">\${parts.join('')}</div>\`;
}

// \u2500\u2500 BPM flow diagram (SVG, no library) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Positions come from the designer (ElementX/ElementY); when a body has none,
// nodes are laid out by depth from the start node. Node status compares the
// same walk-order number on the other side.

function bpmFlowStatus(g, other, selfIsA) {
  const m = {};
  for (const n of (g && g.nodes) || []) {
    const o = other && other.nodes ? other.nodes.find(x => x.n === n.n) : null;
    if (selfIsA) m[n.n] = o ? '' : 'del';
    else m[n.n] = !o ? 'changed' : (o.widget === n.widget && o.sig === n.sig ? '' : 'changed');
  }
  return m;
}

function bpmWidgetShort(w) {
  return String(w || '').replace(/Action2?$/, '').replace(/Condition$/, ' Cond').replace(/([a-z])([A-Z])/g, '$1 $2');
}

function bpmFlowSvg(g, sm) {
  if (!g || !g.nodes || !g.nodes.length) return '<div class="only-info">No widget graph</div>';
  const W = 176, H = 46, SW = 72, SH = 30;
  const pos = new Map();
  if (g.nodes.some(n => n.x || n.y)) {
    // Designer boxes are much smaller than ours: spread the coordinates until
    // no two boxes overlap (keeps the designer's arrangement, just scaled).
    let need = 1;
    for (let i = 0; i < g.nodes.length; i++) for (let j = i + 1; j < g.nodes.length; j++) {
      const a = g.nodes[i], c = g.nodes[j];
      const fit = Math.max(Math.abs(a.x - c.x) / (W + 24), Math.abs(a.y - c.y) / (H + 24));
      if (fit > 0 && fit < 1) need = Math.max(need, 1 / fit);
    }
    const k = Math.min(need, 4);
    for (const n of g.nodes) pos.set(n.n, { x: n.x * k, y: n.y * k, w: W, h: H });
  } else {
    const depth = new Map([[g.nodes[0].n, 0]]), q = [g.nodes[0].n];
    while (q.length) {
      const c = q.shift();
      for (const e of g.edges) if (e.from === c && e.to != null && !depth.has(e.to)) { depth.set(e.to, depth.get(c) + 1); q.push(e.to); }
    }
    const rows = {};
    for (const n of g.nodes) {
      const d = depth.has(n.n) ? depth.get(n.n) : 0;
      rows[d] = (rows[d] || 0) + 1;
      pos.set(n.n, { x: d * (W + 80), y: (rows[d] - 1) * (H + 50), w: W, h: H });
    }
  }
  // Start marker, up-left of the first node (the designer keeps its own spot
  // for it, which neither body format exposes).
  const first = pos.get(g.nodes[0].n);
  pos.set('start', { x: first.x - SW - 60, y: first.y - SH - 40, w: SW, h: SH });
  const edgesIn = [{ from: 'start', to: g.nodes[0].n, label: '' }, ...g.edges];

  const all = [...pos.values()];
  const minX = Math.min(...all.map(p => p.x)), minY = Math.min(...all.map(p => p.y)), PAD = 30;
  for (const p of all) { p.x = p.x - minX + PAD; p.y = p.y - minY + PAD; }
  const width = Math.max(...all.map(p => p.x + p.w)) + PAD + 90;
  const height = Math.max(...all.map(p => p.y + p.h)) + PAD + 30;

  // Port routing: leave/enter on the side facing the other box.
  const port = (p, side, shift) => side === 'r' ? [p.x + p.w, p.y + p.h / 2 + shift] : side === 'l' ? [p.x, p.y + p.h / 2 + shift]
    : side === 'b' ? [p.x + p.w / 2 + shift, p.y + p.h] : [p.x + p.w / 2 + shift, p.y];
  const dirv = { r: [1, 0], l: [-1, 0], b: [0, 1], t: [0, -1] };
  let edges = '', labels = '';
  for (const e of edgesIn) {
    const a = pos.get(e.from); if (!a) continue;
    const shift = e.label === 'True' ? -10 : e.label === 'False' ? 10 : 0;
    const b = e.to != null ? pos.get(e.to) : null;
    if (!b) {
      if (!e.label) continue;
      const [x1, y1] = port(a, 'r', shift);
      edges += \`<path d="M\${x1},\${y1} h16" class="bf-edge bf-end" />\`;
      labels += \`<text x="\${x1 + 20}" y="\${y1 + 3}" class="bf-elbl">\${esc(e.label)}: end</text>\`;
      continue;
    }
    const dx = (b.x + b.w / 2) - (a.x + a.w / 2), dy = (b.y + b.h / 2) - (a.y + a.h / 2);
    const vertical = Math.abs(dy) > Math.abs(dx) * 0.6;
    const sa = vertical ? (dy > 0 ? 'b' : 't') : (dx > 0 ? 'r' : 'l');
    const sb = vertical ? (dy > 0 ? 't' : 'b') : (dx > 0 ? 'l' : 'r');
    const [x1, y1] = port(a, sa, shift), [x2, y2] = port(b, sb, 0);
    const k = Math.max(30, Math.min(120, (vertical ? Math.abs(dy) : Math.abs(dx)) / 2));
    const c1 = [x1 + dirv[sa][0] * k, y1 + dirv[sa][1] * k], c2 = [x2 + dirv[sb][0] * k, y2 + dirv[sb][1] * k];
    edges += \`<path d="M\${x1},\${y1} C\${c1[0]},\${c1[1]} \${c2[0]},\${c2[1]} \${x2},\${y2}" class="bf-edge" marker-end="url(#bfArrow)" />\`;
    if (e.label) labels += \`<text x="\${x1 + dirv[sa][0] * 6 + (vertical ? 4 : 0)}" y="\${y1 + dirv[sa][1] * 12 + (vertical ? 0 : -4)}" class="bf-elbl">\${esc(e.label)}</text>\`;
  }
  const s = pos.get('start');
  let nodes = \`<g class="bf-node bf-start"><rect x="\${s.x}" y="\${s.y}" width="\${s.w}" height="\${s.h}" rx="4" /><text x="\${s.x + s.w / 2}" y="\${s.y + 19}" class="bf-t1" text-anchor="middle">Start</text></g>\`;
  for (const n of g.nodes) {
    const p = pos.get(n.n), st = sm[n.n] || '';
    const label = (n.label || '').length > 26 ? n.label.slice(0, 25) + '...' : (n.label || '');
    nodes += \`<g class="bf-node bf-\${n.kind}\${st ? ' bf-' + st : ''}"><title>\${esc('[' + n.n + '] ' + n.widget + (n.label ? ' - ' + n.label : '') + '\\n\\n' + String(n.sig || '').slice(0, 1200))}</title>
      <rect x="\${p.x}" y="\${p.y}" width="\${p.w}" height="\${p.h}" rx="\${n.kind === 'condition' ? 14 : 4}" />
      <text x="\${p.x + 8}" y="\${p.y + 18}" class="bf-t1">[\${n.n}] \${esc(bpmWidgetShort(n.widget))}</text>
      \${label ? \`<text x="\${p.x + 8}" y="\${p.y + 34}" class="bf-t2">\${esc(label)}</text>\` : ''}
    </g>\`;
  }
  return \`<svg class="bf-svg" width="\${width}" height="\${height}" viewBox="0 0 \${width} \${height}">
    <defs><marker id="bfArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="bf-arrow" /></marker></defs>
    \${edges}\${nodes}\${labels}</svg>\`;
}

function bpmFlowHtml(d, ea, eb) {
  const col = (e, other, isA, label) => \`<div><div class="diff-col-hdr kin-side">\${esc(label)}</div>
    <div class="bf-wrap">\${e ? bpmFlowSvg(e.graph, bpmFlowStatus(e.graph, other && other.graph, isA)) : \`<div class="only-info">\${isA ? 'Not in ' + esc(ea) + ' (added in B)' : 'Not in ' + esc(eb) + ' (deleted in B)'}</div>\`}</div></div>\`;
  return \`<div class="wf-bar"><span class="wf-legend"><i class="kin-lg-ch"></i>changed / added in B <i class="kin-lg-del"></i>deleted in B | hover a node for its settings/code</span></div>
    <div class="wf-grid">\${col(d.a, d.b, true, 'A (control): ' + ea)}\${col(d.b, d.a, false, 'B: ' + eb)}</div>\`;
}
`});var ss=se(Ro=>{"use strict";var nt=require("vscode"),{EpicorClient:os}=sr(),{BpmClient:Vl}=zt(),it=zi(),Mo=rs(),Tg=Hl(),{directiveToCanonicalText:$g}=Lt(),{describeBody:Jl,normalizeCode:zl}=Et(),{KineticMetaFXClient:Ng}=Fr(),Kl=cr();function Bg(t){let e=Jl(t);return e.kind!=="flow"?{code:e.code,usings:e.usings,isFlow:!1}:{code:$g(e.xaml)||e.xaml,usings:e.usings,isFlow:!0}}function Gl(t){let e=t.EfxFunction||[],n=t.EfxFunctionSignature||[],r=t.EfxLibrary||[],o={};for(let l of n){let u=`${l.LibraryID}|${l.FunctionID}`;o[u]||(o[u]={inputs:[],outputs:[]});let p={name:l.ArgumentName,type:l.DataType,order:l.Order};(l.Response?o[u].outputs:o[u].inputs).push(p)}for(let l of Object.keys(o))o[l].inputs.sort((u,p)=>u.order-p.order),o[l].outputs.sort((u,p)=>u.order-p.order);let i={},s=(l,u,p)=>{(i[l]=i[l]||{})[u]=(i[l]||{})[u]||[],i[l][u].push(p)};for(let l of t.EfxRefLibrary||[])s(l.LibraryID,"libs",l.LibraryRef);for(let l of t.EfxRefAssembly||[])s(l.LibraryID,"assemblies",l.Assembly);for(let l of t.EfxRefService||[])s(l.LibraryID,"services",l.ServiceID);for(let l of t.EfxRefTable||[])s(l.LibraryID,"tables",`${l.TableID} (${l.Updatable?"rw":"ro"})`);let a={};for(let l of r)a[l.LibraryID]=l;let c={};for(let l of e){let{code:u,usings:p,isFlow:y}=Bg(l.Body);c[l.LibraryID]||(c[l.LibraryID]={}),c[l.LibraryID][l.FunctionID]={...l,_code:u,_usings:p,_isFlow:y,_sig:o[`${l.LibraryID}|${l.FunctionID}`]||{inputs:[],outputs:[]}}}return{fnMap:c,refMap:i,libDetail:a}}function Lg(t,e){let n={},r=!1;for(let[a,c]of[["_code","Code"],["_usings","Usings"]]){let l=t[a]||"",u=e[a]||"",p=zl(l)===zl(u);p||(r=!0),n[c]={a:l,b:u,same:p}}for(let a of["Description","Kind","RequireTransaction","SingleRowMode","Private","Disabled"]){let c=String(t[a]??""),l=String(e[a]??""),u=c===l;u||(r=!0),n[a]={a:c,b:l,same:u}}let o=a=>(a||[]).map(c=>`${c.name}: ${c.type}`).join(", "),i=t._sig||{},s=e._sig||{};for(let[a,c]of[["Inputs","inputs"],["Outputs","outputs"]]){let l=o(i[c]),u=o(s[c]),p=l===u;p||(r=!0),n[a]={a:l,b:u,same:p,params_a:i[c]||[],params_b:s[c]||[]}}return n.hasDiff=r,n}var Og=["DirectDBAccess","AllowCustomCodeFunctions","AllowCustomCodeWidgets","Frozen","Disabled"],Fg=["Description","Owner","Revision","EpicorVersion","Mode","Notes","Package","PackageVersion","Publisher","LockedBy","LockedOn","DebugMode","DumpSources","AdvTracing"];function _g(t,e,n,r){let o={},i=!1;for(let s of["libs","assemblies","services","tables"]){let a=[...t[s]||[]].sort().join(`
`),c=[...e[s]||[]].sort().join(`
`),l=a===c;l||(i=!0),o[s]={a,b:c,same:l}}for(let s of Og){let a=String((n||{})[s]??""),c=String((r||{})[s]??""),l=a===c;l||(i=!0),o[s]={a,b:c,same:l}}for(let s of Fg){let a=String((n||{})[s]??""),c=String((r||{})[s]??"");o[s]={a,b:c,same:a===c,infoOnly:!0}}return o.hasDiff=i,o}function Po(t){return t?{FunctionID:t.FunctionID||"",Description:t.Description||"",Kind:t.Kind,RequireTransaction:t.RequireTransaction,SingleRowMode:t.SingleRowMode,Private:t.Private,Disabled:t.Disabled,_code:t._code||"",_usings:t._usings||"",_sig:t._sig||{inputs:[],outputs:[]}}:null}function Mg(t,e,n,r,o,i,s,a){let c=[...new Set([...t.map(u=>u.LibraryID),...e.map(u=>u.LibraryID),...Object.keys(n),...Object.keys(r)])].sort(),l=[];for(let u of c){let p=u in n||u in s,y=u in r||u in a,A=n[u]||{},C=r[u]||{},B=[...new Set([...Object.keys(A),...Object.keys(C)])].sort(),P=[];for(let S of B){let N=A[S],U=C[S];if(!N)P.push({fnID:S,status:"only-b",fa:null,fb:Po(U)});else if(!U)P.push({fnID:S,status:"only-a",fa:Po(N),fb:null});else{let z=Lg(N,U);P.push({fnID:S,status:z.hasDiff?"diff":"match",fa:Po(N),fb:Po(U),fields:z})}}let q=_g(o[u]||{},i[u]||{},s[u],a[u]),E;p?y?P.some(S=>S.status!=="match")||q.hasDiff?E="diff":E="match":E="only-a":E="only-b",l.push({libID:u,status:E,inA:p,inB:y,libDiff:q,fnDiffs:P})}return l}function is(t){return Array.isArray(t)?t.map(is):t&&typeof t=="object"?Object.keys(t).sort().reduce((e,n)=>(e[n]=is(t[n]),e),{}):t}function Yl(t){if(!t||!t.trim())return t||"";try{return JSON.stringify(is(JSON.parse(t)),null,2)}catch{return t}}async function Xl(t,e,n,r,o=()=>{}){o("Fetching library lists\u2026");let[i,s]=await Promise.all([t.getLibraryList(),e.getLibraryList()]),a=[...new Set([...i.map(N=>N.LibraryID),...s.map(N=>N.LibraryID)])];o(`Fetching ${a.length} libraries from both environments\u2026`);let[c,l]=await Promise.all([t.request(t.getDesignerUrl("GetLibraries"),{libraryIds:a}),e.request(e.getDesignerUrl("GetLibraries"),{libraryIds:a})]);o("Computing diff\u2026");for(let[N,U]of[[c,n],[l,r]])if(!N||typeof N!="object")throw new Error(`Unexpected GetLibraries response from ${U} \u2014 expected JSON, got ${typeof N}.`);let u=c.returnObj||c,p=l.returnObj||l,{fnMap:y,refMap:A,libDetail:C}=Gl(u),{fnMap:B,refMap:P,libDetail:q}=Gl(p),E=Mg(i,s,y,B,A,P,C,q),S={match:0,diff:0,"only-a":0,"only-b":0};for(let N of E)S[N.status]=(S[N.status]||0)+1;return{meta:{env_a_name:n,env_b_name:r,counts:S,total:E.length},libraries:E}}async function Ql(t,e,n,r,o=()=>{}){let i=new Vl(t),s=new Vl(e),a=[],c=async(A,C)=>{let B=await A.getBpmServices(),P=6,q=new Array(B.length),E=0,S=async()=>{for(;E<B.length;){let f=E++,{SystemCode:w,ServiceKind:x,ServiceName:I}=B[f];q[f]=await A.getBpmMethodsByService(w,x,I)}};await Promise.all(Array.from({length:Math.min(P,B.length)},S));let N=[],U=[];for(let f of q){for(let w of f.methods)N.push({...w,Source:w.Source||"BO"});for(let w of f.directives)U.push({...w,Source:w.Source||"BO"})}for(let[f,w]of[["DB","data"],["DQ","UBAQ"]])try{let x=await A.getBpmRowsBySource(f);for(let I of x.methods)N.push({...I,Source:f});for(let I of x.directives)U.push({...I,Source:f})}catch(x){a.push(`${C}: ${w} directives not loaded \u2014 ${x.message}`)}let z=new Set;return{methods:N,directives:U.filter(f=>{let w=f.DirectiveID||it.directiveKey(f);return z.has(w)?!1:(z.add(w),!0)})}};o("Fetching BPM directives from both environments\u2026");let[l,u]=await Promise.all([c(i,n),c(s,r)]),p=it.mixedFormatPairs(l.directives,u.directives);if(p.length){o(`Normalizing ${p.length} directive(s) stored in different formats\u2026`);let A=0,C=0,B=async()=>{for(;A<p.length;){let{a:P,b:q}=p[A++];try{let[E,S]=await Promise.all([i.getKineticDirective(P.DirectiveID),s.getKineticDirective(q.DirectiveID)]),N=E&&it.jsonToCanonical(E),U=S&&it.jsonToCanonical(S);if(!N||!U){C++;continue}P._origFormat=it.bodyFormat(P.Body),q._origFormat=it.bodyFormat(q.Body),P._canon={format:"json",...N},q._canon={format:"json",...U},P._normalized=q._normalized=!0}catch{C++}}};await Promise.all(Array.from({length:Math.min(6,p.length)},B)),C&&a.push(`${C} directive pair(s) stored as XAML vs JSON could not be normalized \u2014 they compare as raw text and will show as different.`)}o("Computing BPM diff\u2026");let y=it.buildBpmCompare(l.methods,l.directives,u.methods,u.directives);return y.warnings=a,{bpmData:y,rawA:new Map(l.directives.map(A=>[it.directiveKey(A),A.Body||""])),rawB:new Map(u.directives.map(A=>[it.directiveKey(A),A.Body||""]))}}var _r=class t{constructor(e,n){this.panel=e,this.context=n,this.disposed=!1,e.webview.onDidReceiveMessage(async r=>{try{switch(r.command){case"ready":this._postProfiles();break;case"runCompare":await this._runFunctionsCompare(r);break;case"runBpmCompare":await this._runBpmCompare(r);break;case"runLayersCompare":await this._runLayersCompare(r);break;case"fetchLayerList":await this._fetchLayerList(r);break;case"fetchLayerContent":await this._fetchLayerContent(r);break;case"openNativeDiff":await this._openNativeDiff(r);break;case"openBpmRaw":await this._openBpmRaw(r);break;case"applyFunction":await this._applyFunction(r);break}}catch(o){this._post({command:"error",message:o.message})}}),e.onDidDispose(()=>{this.disposed=!0,t.panels.delete(t.KEY)}),e.webview.html=this.getHtml()}static show(e){let n=t.panels.get(t.KEY);if(n&&!n.disposed){n.panel.reveal();return}let r=nt.window.createWebviewPanel("efxCompare","Compare",nt.ViewColumn.Two,{enableScripts:!0,retainContextWhenHidden:!0});t.panels.set(t.KEY,new t(r,e))}_post(e){this.disposed||this.panel.webview.postMessage(e)}_postProfiles(){let e=nt.workspace.getConfiguration().get("efx.profiles")||[],n=nt.workspace.getConfiguration().get("efx.activeProfile")||"",r=nt.workspace.getConfiguration().get("efx.activeCompany")||"";this._post({command:"profiles",data:e.map(o=>({name:o.name,companies:o.companies||[]})),activeProfile:n,activeCompany:r})}async _config(e,n){let o=(nt.workspace.getConfiguration().get("efx.profiles")||[]).find(s=>s.name===e);if(!o)throw new Error(`Profile "${e}" not found`);let i=await Kl.preflight(o);if(i)throw new Error(i);return Kl.clientConfig(o,n)}async _efxClient(e,n){return new os(await this._config(e,n))}async _metafxClient(e,n){return new Ng(await this._config(e,n))}async _runFunctionsCompare({profileA:e,companyA:n,profileB:r,companyB:o}){this._post({command:"status",text:"Building clients\u2026"}),this._post({command:"compareStarted"});try{let[i,s]=await Promise.all([this._efxClient(e,n),this._efxClient(r,o)]),a=await Xl(i,s,e,r,c=>this._post({command:"status",text:c}));this._post({command:"functionsReady",data:a})}catch(i){this._post({command:"error",tab:"functions",message:i.message})}}async _runBpmCompare({profileA:e,companyA:n,profileB:r,companyB:o}){this._post({command:"status",text:"Fetching BPM services\u2026"});try{let[i,s]=await Promise.all([this._efxClient(e,n),this._efxClient(r,o)]),{bpmData:a,rawA:c,rawB:l}=await Ql(i,s,e,r,u=>this._post({command:"status",text:u}));this._bpmRawA=c,this._bpmRawB=l,this._post({command:"bpmReady",data:a})}catch(i){this._post({command:"error",tab:"bpm",message:i.message})}}async _runLayersCompare({profileA:e,companyA:n,profileB:r,companyB:o}){this._post({command:"status",text:"Fetching app list\u2026"});try{let[i,s]=await Promise.all([this._metafxClient(e,n),this._metafxClient(r,o)]),[a,c]=await Promise.all([i.listApps(),s.listApps()]),l=Mo.buildLayerApps(a,c,n===o);this._post({command:"layersReady",data:l})}catch(i){this._post({command:"error",tab:"layers",message:i.message})}}async _fetchLayerList({appId:e,profileA:n,companyA:r,profileB:o,companyB:i}){this._post({command:"layerListLoading",appId:e});try{let[s,a]=await Promise.all([this._metafxClient(n,r),this._metafxClient(o,i)]),[c,l]=await Promise.all([s.getLayers(e).then(u=>({layers:u})).catch(u=>(console.error("[layers A]",u.message),{layers:[],error:u.message})),a.getLayers(e).then(u=>({layers:u})).catch(u=>(console.error("[layers B]",u.message),{layers:[],error:u.message}))]);this._post({command:"status",text:`Layers for ${e}: ${n}=${c.error?"ERROR":c.layers.length}, ${o}=${l.error?"ERROR":l.layers.length}`}),this._post({command:"layerListReady",appId:e,layersA:c.layers,layersB:l.layers,errorA:c.error||null,errorB:l.error||null})}catch(s){this._post({command:"layerListError",appId:e,message:s.message})}}async _fetchLayerContent({appId:e,layerKey:n,layerA:r,layerB:o,profileA:i,companyA:s,profileB:a,companyB:c}){this._post({command:"layerContentLoading",appId:e,layerKey:n});try{let[l,u]=await Promise.all([this._metafxClient(i,s),this._metafxClient(a,c)]),p=(E,S,N)=>{let U=S&&(S.LayerName||S.LayerDescription);return U?E.getAppForLayer(e,U,S.DeviceType).then(z=>({raw:z})).catch(z=>(console.error(`[comparePanel] getAppForLayer ${N} failed:`,z.message),{raw:null,error:z.message})):Promise.resolve({raw:null})},[y,A]=await Promise.all([p(l,r,"A"),p(u,o,"B")]);if(y.error&&A.error)throw new Error(`Could not load layer content from either environment \u2014 ${y.error} / ${A.error}`);if(y.error||A.error){this._post({command:"layerContentError",appId:e,layerKey:n,message:`${y.error?i:a} failed: ${y.error||A.error}`});return}let C=E=>E?JSON.stringify(E,null,2):"",B=Yl(C(y.raw)),P=Yl(C(A.raw)),q=Mo.diffAppSections(y.raw,A.raw);(!y.raw||!A.raw)&&(q=q.map(E=>({...E,items:[]}))),this._post({command:"layerSectionsReady",appId:e,layerKey:n,sections:q,wireA:Mo.buildWireframe(y.raw),wireB:Mo.buildWireframe(A.raw)}),this._post({command:"layerContentReady",appId:e,layerKey:n,normA:B,normB:P,same:B===P})}catch(l){console.error("[comparePanel] _fetchLayerContent error:",l.message),this._post({command:"layerContentError",appId:e,layerKey:n,message:l.message})}}async _applyFunction({libraryId:e,functionId:n,direction:r,profileA:o,companyA:i,profileB:s,companyB:a}){let c=r==="aToB"?o:s,l=r==="aToB"?i:a,u=r==="aToB"?s:o,p=r==="aToB"?a:i,y=`${e}.${n}`;if(await nt.window.showWarningMessage(`Apply ${y} from ${c} -> ${u}?`,{modal:!0},"Apply")!=="Apply"){this._post({command:"applyFnCancelled",libraryId:e,functionId:n});return}this._post({command:"applyFnStarted",libraryId:e,functionId:n});let C=!1,B=null;try{let[P,q]=await Promise.all([this._efxClient(c,l),this._efxClient(u,p)]);B=q,this._post({command:"applyFnStatus",libraryId:e,functionId:n,text:`Reading ${y} from ${c}\u2026`});let E=await P.getLibrary(e),S=E?.EfxFunction?.find(W=>W.FunctionID===n);if(!S)throw new Error(`${y} not found on ${c}`);if(Jl(S.Body).kind==="flow")throw new Error(`${y} is a widget-based function \u2014 apply only supports code-based functions.`);let{code:N,usings:U}=os.extractCode(S.Body);this._post({command:"applyFnStatus",libraryId:e,functionId:n,text:`Checking ${u}\u2026`});let z=await B.getLibrary(e),f=z?.EfxLibrary?.[0];if(!f)throw new Error(`Library ${e} does not exist on ${u} \u2014 create it there first.`);if(!z.EfxFunction?.some(W=>W.FunctionID===n))throw new Error(`${y} does not exist on ${u} \u2014 this applies changes to existing functions, it cannot create new ones.`);if(f.Frozen===!0){if(!f.Published)throw new Error(`${e} is locked/frozen on ${u}. Unfreeze it in Epicor first.`);if(await nt.window.showWarningMessage(`${e} is promoted to production on ${u}. Demote it, apply ${n}, then re-promote?`,{modal:!0},"Demote, Apply, Re-promote")!=="Demote, Apply, Re-promote"){this._post({command:"applyFnCancelled",libraryId:e,functionId:n});return}this._post({command:"applyFnStatus",libraryId:e,functionId:n,text:`Demoting ${e} on ${u}\u2026`}),await B.demoteFromProduction(e),C=!0}this._post({command:"applyFnStatus",libraryId:e,functionId:n,text:`Applying to ${u}\u2026`});let w=await B.validateFunctionViaWrapper(e,n,N,U,"Utilities","ApplyChangesWithDiagnostics");if(!w.saved){let W=(w.diagnostics||w.errors||[]).map(H=>typeof H=="object"&&H!==null?[H.Code,H.Message].filter(Boolean).join(": "):String(H));throw new Error(W[0]||w.outMsg||w.outResult||"Apply rejected by Epicor")}this._post({command:"applyFnStatus",libraryId:e,functionId:n,text:`Verifying on ${u}\u2026`});let x=await B.getLibrary(e),I=x?.EfxFunction?.find(W=>W.FunctionID===n);if(!I)throw new Error(`Verification failed: ${y} not found on ${u} after apply.`);let L=os.extractCode(I.Body).code,O=W=>String(W||"").replace(/\r\n/g,`
`).trimEnd();if(O(L)!==O(N))throw new Error(`Apply reported success, but ${u} code does not match ${c}.`);let V=W=>JSON.stringify((W?.EfxFunctionSignature||[]).filter(H=>H.FunctionID===n).map(H=>[H.ArgumentName,H.DataType,!!H.Response,!!H.Optional]).sort()),j=V(E)!==V(x);this._post({command:"applyFnDone",libraryId:e,functionId:n}),j?nt.window.showWarningMessage(`Applied ${y} to ${u} \u2014 but signatures still differ. Code only; edit parameters via Execute -> Edit Signatures.`):nt.window.showInformationMessage(`Verified ${y} on ${u} \u2014 code matches ${c}`)}catch(P){this._post({command:"applyFnError",libraryId:e,functionId:n,message:P.message})}finally{if(C&&B)try{this._post({command:"applyFnStatus",libraryId:e,functionId:n,text:`Re-promoting ${e}\u2026`}),await B.promoteToProduction(e),this._post({command:"applyFnStatus",libraryId:e,functionId:n,text:""})}catch(P){nt.window.showErrorMessage(`${e} on ${u} could NOT be re-promoted and is still demoted \u2014 promote it manually. (${P.message})`)}}}async _openBpmRaw({keyA:e,keyB:n,name:r,labelA:o,labelB:i}){let s=e&&this._bpmRawA&&this._bpmRawA.get(e)||"",a=n&&this._bpmRawB&&this._bpmRawB.get(n)||"",c=it.bodyFormat(s),l=it.bodyFormat(a),u=y=>y==="json"?"json":y==="xaml"?"xml":null,p=u(c)&&(u(c)===u(l)||l==="empty")?u(c):c==="empty"&&u(l)?u(l):"txt";await this._openNativeDiff({diffId:"raw::"+(e||n),fileName:String(r||"directive").replace(/[^a-zA-Z0-9._-]/g,"_")+"."+p,labelA:o,labelB:i,contentA:it.prettyBody(s),contentB:it.prettyBody(a)})}async _openNativeDiff({diffId:e,fileName:n,labelA:r,labelB:o,contentA:i,contentB:s}){let a=require("os"),c=require("path"),l=require("fs"),u=require("crypto"),p=i||"",y=s||"",A=(n||"diff").replace(/[^a-zA-Z0-9._-]/g,"_"),C=u.createHash("sha1").update(`${e||""}::${n||""}`).digest("hex").slice(0,12),B=(S,N)=>{let U=String(S||"").replace(/[^a-zA-Z0-9._-]/g,"_")||N,z=c.join(a.tmpdir(),"efx-compare",C,U);return l.mkdirSync(z,{recursive:!0}),z},P=c.join(B(r,"A"),A),q=c.join(B(o,"B"),A);l.writeFileSync(P,p,"utf8"),l.writeFileSync(q,y,"utf8");let E=`${n}: ${r||"A"} vs ${o||"B"}`;await nt.commands.executeCommand("vscode.diff",nt.Uri.file(P),nt.Uri.file(q),E)}getHtml(){return`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Compare</title>
<style>
/* \u2500\u2500 Reset & root \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
*{box-sizing:border-box;margin:0;padding:0}
body{
  font-family:var(--vscode-font-family);
  font-size:var(--vscode-font-size);
  color:var(--vscode-foreground);
  background:var(--vscode-editor-background);
  height:100vh;display:flex;flex-direction:column;overflow:hidden;
}

/* \u2500\u2500 Semantic diff status colors \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
:root{
  --c-match:   var(--vscode-testing-iconPassed,   #3fb950);
  --c-diff:    var(--vscode-list-warningForeground,#cca700);
  --c-only-a:  var(--vscode-gitDecoration-deletedResourceForeground,  #f85149);
  --c-only-b:  var(--vscode-charts-purple, #bc8cff);
  --c-match-bg:  rgba(63,185,80,  .10);
  --c-diff-bg:   rgba(204,167,0,  .10);
  --c-only-a-bg: rgba(248,81,73,  .10);
  --c-only-b-bg: rgba(188,140,255,.10);
}

/* \u2500\u2500 Header \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.top-bar{
  padding:10px 16px;
  border-bottom:1px solid var(--vscode-panel-border);
  background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.03));
  flex-shrink:0;
  display:flex;align-items:center;gap:12px;flex-wrap:wrap;
}
.top-bar h1{font-size:14px;font-weight:700;white-space:nowrap}
.picker{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1}
.env-group{display:flex;align-items:center;gap:6px}
.env-label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;
  color:var(--vscode-descriptionForeground);white-space:nowrap}
.env-label.a{color:var(--c-only-a)}
.env-label.b{color:var(--c-only-b)}
select{
  background:var(--vscode-dropdown-background);
  color:var(--vscode-dropdown-foreground);
  border:1px solid var(--vscode-dropdown-border);
  border-radius:3px;padding:4px 6px;
  font-size:12px;font-family:var(--vscode-font-family);cursor:pointer;
}
select:focus{outline:1px solid var(--vscode-focusBorder)}
.vs-sep{color:var(--vscode-descriptionForeground);font-size:11px;font-weight:600}
.run-btn{
  background:var(--vscode-button-background);
  color:var(--vscode-button-foreground);
  border:none;border-radius:3px;padding:5px 14px;
  font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;
}
.run-btn:hover{background:var(--vscode-button-hoverBackground)}
.run-btn:disabled{opacity:.4;cursor:not-allowed}
.status-bar{
  padding:3px 16px;font-size:11px;color:var(--vscode-descriptionForeground);
  font-style:italic;border-bottom:1px solid var(--vscode-panel-border);
  background:var(--vscode-editor-background);flex-shrink:0;min-height:22px;
}

/* \u2500\u2500 Type tabs \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.type-tabs{
  display:flex;border-bottom:2px solid var(--vscode-panel-border);
  background:var(--vscode-sideBar-background,var(--vscode-editor-background));flex-shrink:0;
}
.type-tab{
  background:none;border:none;padding:8px 16px;cursor:pointer;
  font-family:var(--vscode-font-family);font-size:12px;font-weight:700;
  color:var(--vscode-descriptionForeground);
  border-bottom:2px solid transparent;margin-bottom:-2px;transition:color .15s;
}
.type-tab:hover:not(.active){color:var(--vscode-foreground)}
.type-tab.active{color:var(--vscode-foreground);border-bottom-color:var(--vscode-button-background)}
.tab-badge{
  font-size:9px;padding:1px 5px;border-radius:10px;margin-left:5px;font-weight:700;
  background:var(--vscode-badge-background);color:var(--vscode-badge-foreground);
}
.type-tab.active .tab-badge{background:var(--c-only-b-bg);color:var(--c-only-b)}
.type-pane{display:none;flex-direction:column;flex:1;overflow:hidden}
.type-pane.active{display:flex}

/* \u2500\u2500 Summary filter tabs (replaces pills) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.summary{
  display:flex;gap:0;padding:0;
  border-bottom:2px solid var(--vscode-panel-border);
  background:var(--vscode-sideBar-background,var(--vscode-editor-background));
  flex-shrink:0;overflow-x:auto;
}
.chip{
  background:none;border:none;border-bottom:2px solid transparent;margin-bottom:-2px;
  padding:7px 14px;cursor:pointer;
  font-family:var(--vscode-font-family);font-size:11px;font-weight:600;
  color:var(--vscode-descriptionForeground);
  white-space:nowrap;transition:color .15s;user-select:none;
  display:inline-flex;align-items:center;gap:5px;
}
.chip:hover:not(.active){color:var(--vscode-foreground)}
.chip.active{color:var(--vscode-foreground)}
.chip-all.active    {border-bottom-color:var(--vscode-button-background)}
.chip-match.active  {border-bottom-color:var(--c-match)}
.chip-diff.active   {border-bottom-color:var(--c-diff)}
.chip-only-a.active {border-bottom-color:var(--c-only-a)}
.chip-only-b.active {border-bottom-color:var(--c-only-b)}
.chip-count{
  font-size:9px;padding:1px 5px;border-radius:10px;font-weight:700;
  background:var(--vscode-badge-background);color:var(--vscode-badge-foreground);
}

/* \u2500\u2500 Filter bar \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.filter-bar{
  padding:6px 16px;border-bottom:1px solid var(--vscode-panel-border);flex-shrink:0;
}
.search{
  background:var(--vscode-input-background);color:var(--vscode-input-foreground);
  border:1px solid var(--vscode-input-border);border-radius:3px;
  padding:4px 8px;font-size:11px;font-family:var(--vscode-editor-font-family);
  outline:none;width:220px;transition:border-color .15s;
}
.search:focus{border-color:var(--vscode-focusBorder)}

/* \u2500\u2500 Split grid \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.split-grid{display:grid;grid-template-columns:280px 1fr;flex:1;overflow:hidden}
.list-col{
  border-right:1px solid var(--vscode-panel-border);overflow-y:auto;
  background:var(--vscode-sideBar-background,var(--vscode-editor-background));
}
.list-col::-webkit-scrollbar{width:4px}
.list-col::-webkit-scrollbar-thumb{background:var(--vscode-scrollbarSlider-background);border-radius:2px}
.detail-col{overflow-y:auto;background:var(--vscode-editor-background)}
.detail-col::-webkit-scrollbar{width:4px}
.detail-col::-webkit-scrollbar-thumb{background:var(--vscode-scrollbarSlider-background);border-radius:2px}

/* \u2500\u2500 List items \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.list-item{
  padding:7px 12px;border-bottom:1px solid var(--vscode-panel-border);
  cursor:pointer;display:flex;align-items:center;gap:7px;transition:background .1s;
}
.list-item:hover{background:var(--vscode-list-hoverBackground)}
.list-item.active{background:var(--vscode-list-activeSelectionBackground);color:var(--vscode-list-activeSelectionForeground)}
.list-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0}
.s-match   .list-dot{background:var(--c-match)}
.s-diff    .list-dot{background:var(--c-diff)}
.s-only-a  .list-dot{background:var(--c-only-a)}
.s-only-b  .list-dot{background:var(--c-only-b)}
.s-in-both .list-dot{background:var(--vscode-descriptionForeground)}
.s-ts-diff .list-dot{background:var(--c-diff)}
.list-name{font-size:11px;font-family:var(--vscode-editor-font-family);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.list-badge{font-size:9px;font-family:var(--vscode-editor-font-family);padding:1px 5px;border-radius:2px;font-weight:700;flex-shrink:0}
.s-match   .list-badge{background:var(--c-match-bg);color:var(--c-match)}
.s-diff    .list-badge{background:var(--c-diff-bg);color:var(--c-diff)}
.s-only-a  .list-badge{background:var(--c-only-a-bg);color:var(--c-only-a)}
.s-only-b  .list-badge{background:var(--c-only-b-bg);color:var(--c-only-b)}
.s-in-both .list-badge{background:var(--vscode-badge-background);color:var(--vscode-badge-foreground)}
.s-ts-diff .list-badge{background:var(--c-diff-bg);color:var(--c-diff)}
.list-delta{font-size:9px;color:var(--vscode-descriptionForeground);font-family:var(--vscode-editor-font-family)}
.no-results{padding:24px;text-align:center;color:var(--vscode-descriptionForeground);font-size:11px}

/* \u2500\u2500 Empty / loading states \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.empty-state{
  height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;
  color:var(--vscode-descriptionForeground);gap:6px;font-size:12px;
}
.load-prompt{
  flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:10px;color:var(--vscode-descriptionForeground);
}
.load-prompt button{
  background:var(--vscode-button-background);color:var(--vscode-button-foreground);
  border:none;border-radius:3px;padding:7px 18px;font-size:12px;font-weight:700;cursor:pointer;
}
.load-prompt button:hover{background:var(--vscode-button-hoverBackground)}
.load-prompt span{font-size:11px;opacity:.7}
.err-banner{
  padding:8px 16px;background:var(--c-only-a-bg);color:var(--c-only-a);
  font-size:12px;border-bottom:1px solid var(--vscode-panel-border);flex-shrink:0;
}

/* \u2500\u2500 Detail header \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.detail-hdr{
  padding:14px 20px;border-bottom:1px solid var(--vscode-panel-border);
  background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.03));
  position:sticky;top:0;z-index:10;
}
.detail-title{font-size:14px;font-weight:700;font-family:var(--vscode-editor-font-family);margin-bottom:5px}
.detail-meta{display:flex;gap:12px;font-size:11px;color:var(--vscode-descriptionForeground);flex-wrap:wrap;margin-bottom:8px}

/* \u2500\u2500 Collapsible lib info \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.lib-info-wrap{margin:10px 16px;border:1px solid var(--vscode-panel-border);border-radius:3px;overflow:hidden}
.lib-info-toggle{
  display:flex;align-items:center;justify-content:space-between;padding:7px 12px;
  background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.03));
  cursor:pointer;user-select:none;
}
.lib-info-toggle:hover{background:var(--vscode-list-hoverBackground)}
.lib-info-label{font-size:11px;font-weight:700;display:flex;align-items:center;gap:6px}
.chevron{font-size:9px;color:var(--vscode-descriptionForeground);transition:transform .15s;flex-shrink:0}
.chevron::before{content:'';display:inline-block;border-left:5px solid currentColor;border-top:4px solid transparent;border-bottom:4px solid transparent}
.chevron.open{transform:rotate(90deg)}

/* \u2500\u2500 Tabs (function body / lib info) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tabs{display:flex;background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.03));border-bottom:1px solid var(--vscode-panel-border)}
.tab{
  background:none;border:none;border-bottom:2px solid transparent;margin-bottom:-1px;
  padding:6px 14px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;
  cursor:pointer;color:var(--vscode-descriptionForeground);transition:all .15s;
  font-family:var(--vscode-font-family);
}
.tab:hover:not(.active){color:var(--vscode-foreground)}
.tab.active{color:var(--vscode-foreground);border-bottom-color:var(--vscode-button-background)}
.pane{display:none}.pane.active{display:block}

/* \u2500\u2500 Function sections & rows \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.fn-section{padding:8px 16px 16px}
.section-lbl{
  font-size:9px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;
  font-family:var(--vscode-editor-font-family);
  padding:8px 0 4px;border-bottom:1px solid var(--vscode-panel-border);margin-bottom:4px;
}
.fn-row{border:1px solid var(--vscode-panel-border);border-radius:3px;margin:4px 0;overflow:hidden}
.fn-row-hdr{
  display:flex;align-items:center;gap:8px;padding:7px 10px;
  background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.03));
  cursor:pointer;user-select:none;
}
.fn-row-hdr:hover{background:var(--vscode-list-hoverBackground)}
.fn-badge{font-size:9px;font-weight:700;padding:2px 6px;border-radius:2px;font-family:var(--vscode-editor-font-family);flex-shrink:0}
.fn-name{font-family:var(--vscode-editor-font-family);font-size:12px;flex:1}
.fn-changed{font-size:10px;color:var(--vscode-descriptionForeground);font-family:var(--vscode-editor-font-family)}
.fn-body{display:none;border-top:1px solid var(--vscode-panel-border)}
.fn-row.open .fn-body{display:block}
.open-diff-btn{
  background:none;border:1px solid var(--vscode-panel-border);
  color:var(--vscode-descriptionForeground);border-radius:3px;
  padding:1px 6px;font-size:10px;cursor:pointer;flex-shrink:0;line-height:1.6;
}
.open-diff-btn:hover{background:var(--vscode-button-secondaryBackground);color:var(--vscode-foreground)}
.detail-actions{display:flex;gap:6px;flex-shrink:0;align-items:center}
.apply-btn{
  background:var(--vscode-button-background);color:var(--vscode-button-foreground);
  border:none;border-radius:3px;padding:4px 10px;font-size:11px;cursor:pointer;
  font-family:var(--vscode-font-family);font-weight:600;
}
.apply-btn:hover{background:var(--vscode-button-hoverBackground)}
.apply-btn:disabled,.apply-btn-disabled{opacity:.5;cursor:default}

/* \u2500\u2500 Side-by-side diff grid \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.diff-wrap{border:1px solid var(--vscode-panel-border);border-radius:2px;overflow:hidden;margin:0}
.diff-col-hdrs{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid var(--vscode-panel-border)}
.diff-col-hdr{padding:4px 10px;font-size:9px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;font-family:var(--vscode-font-family)}
.diff-col-hdr.a{background:var(--c-only-a-bg);color:var(--c-only-a);border-right:1px solid var(--vscode-panel-border)}
.diff-col-hdr.b{background:var(--c-only-b-bg);color:var(--c-only-b)}
.diff-scroll{max-height:480px;overflow-y:auto}
.diff-scroll::-webkit-scrollbar{width:4px}
.diff-scroll::-webkit-scrollbar-thumb{background:var(--vscode-scrollbarSlider-background);border-radius:2px}
.diff-grid{display:grid;grid-template-columns:1fr 1fr}
.diff-cell{
  padding:0 10px;line-height:1.55;
  font-family:var(--vscode-editor-font-family);
  font-size:calc(var(--vscode-editor-font-size, 13px) - 1px);
  white-space:pre-wrap;word-break:break-all;min-height:20px;
}
.diff-cell:nth-child(odd){border-right:1px solid var(--vscode-panel-border)}
.diff-cell.ctx{color:var(--vscode-descriptionForeground)}
.diff-cell.add{background:var(--vscode-diffEditor-insertedTextBackground,rgba(63,185,80,.15));color:var(--vscode-foreground)}
.diff-cell.del{background:var(--vscode-diffEditor-removedTextBackground,rgba(248,81,73,.15));color:var(--vscode-foreground)}
.diff-cell.skip{color:var(--vscode-panel-border);font-style:italic;font-family:var(--vscode-font-family);font-size:10px}
.diff-cell.empty{background:var(--vscode-editor-background);opacity:.25}
.ln{
  color:var(--vscode-editorLineNumber-foreground,rgba(150,150,150,.4));
  min-width:30px;display:inline-block;text-align:right;
  margin-right:12px;user-select:none;font-size:9px;
}

/* \u2500\u2500 Inline list diff (refs) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ref-group{border-bottom:1px solid var(--vscode-panel-border)}
.ref-group:last-child{border-bottom:none}
.ref-group-hdr{display:flex;align-items:center;gap:8px;padding:5px 12px;background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.03));cursor:pointer;user-select:none}
.ref-group-hdr:hover{background:var(--vscode-list-hoverBackground)}
.ref-group-lbl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--vscode-descriptionForeground);flex:1}

/* \u2500\u2500 Meta / sig tables \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.meta-tbl{width:100%;border-collapse:collapse;font-family:var(--vscode-editor-font-family);font-size:11px}
.meta-tbl th{
  padding:5px 12px;text-align:left;font-size:9px;letter-spacing:1px;text-transform:uppercase;
  color:var(--vscode-descriptionForeground);border-bottom:1px solid var(--vscode-panel-border);
  background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.03));font-weight:700;
  font-family:var(--vscode-font-family);
}
.meta-tbl td{padding:5px 12px;border-bottom:1px solid var(--vscode-panel-border);vertical-align:top;max-width:260px;word-break:break-word;white-space:pre-wrap}
.meta-tbl tr.changed td{background:var(--c-diff-bg)}
.meta-tbl td:first-child{color:var(--vscode-descriptionForeground)}
.va{color:var(--c-only-a)}.vb{color:var(--c-only-b)}.vs{color:var(--c-match)}
.sig-sec-lbl{padding:5px 12px;font-size:9px;font-family:var(--vscode-font-family);letter-spacing:1px;color:var(--vscode-descriptionForeground);text-transform:uppercase;border-bottom:1px solid var(--vscode-panel-border);background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.03))}

/* \u2500\u2500 Only-one-side info block \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.only-info{padding:10px 14px;font-size:11px;color:var(--vscode-descriptionForeground)}
.code-preview{
  margin-top:8px;max-height:200px;overflow-y:auto;
  background:var(--vscode-textCodeBlock-background);border-radius:3px;
  padding:8px 10px;font-size:11px;white-space:pre-wrap;word-break:break-all;
  color:var(--vscode-foreground);font-family:var(--vscode-editor-font-family);
}

/* \u2500\u2500 Compare v1 additions \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.filter-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.fb-chk{font-size:11px;display:inline-flex;gap:4px;align-items:center;color:var(--vscode-descriptionForeground);cursor:pointer;user-select:none}
.tag{font-size:9px;padding:1px 5px;border-radius:2px;margin-left:5px;font-weight:600;
  background:var(--vscode-badge-background);color:var(--vscode-badge-foreground);font-family:var(--vscode-font-family);vertical-align:1px}
.tag.warn{background:var(--c-diff-bg);color:var(--c-diff)}
.pre-block{font-family:var(--vscode-editor-font-family);font-size:calc(var(--vscode-editor-font-size,13px) - 1px);
  padding:10px 14px;max-height:420px;overflow:auto;white-space:pre-wrap;word-break:break-all}
.pre-block.dim{color:var(--vscode-descriptionForeground)}
.wf-bar{display:flex;align-items:center;gap:10px;padding:8px 12px;font-size:11px;border-bottom:1px solid var(--vscode-panel-border)}
.wf-legend{display:inline-flex;gap:6px;align-items:center;color:var(--vscode-descriptionForeground)}
.wf-legend i.wf-struct{border:1px dashed var(--c-diff)!important;background:none}
.wf-legend i{display:inline-block;width:10px;height:10px;border-radius:2px;border:1px solid var(--vscode-panel-border)}
.wf-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px}
.wf-page{padding:6px;max-height:640px;overflow:auto;border:1px solid var(--vscode-panel-border);border-top:none}
.wf-node{border:1px solid var(--vscode-panel-border);border-radius:3px;margin:2px;font-size:10px}
.wf-box{display:flex;flex-wrap:wrap;align-content:flex-start;padding:3px;gap:2px}
.wf-box>.wf-lbl{width:100%;font-weight:700;font-size:9px;color:var(--vscode-descriptionForeground);padding:1px 3px}
.wf-leaf{padding:3px 6px;min-width:110px;flex:1 1 130px;border-style:dashed}
.wf-type{opacity:.5;font-size:9px;font-family:var(--vscode-editor-font-family)}
.wf-bind{display:block;opacity:.6;font-size:9px;font-family:var(--vscode-editor-font-family);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wf-changed{background:var(--c-diff-bg)!important;border-color:var(--c-diff)!important}
.wf-only-a{background:var(--c-only-a-bg)!important;border-color:var(--c-only-a)!important}
.wf-only-b{background:var(--c-only-b-bg)!important;border-color:var(--c-only-b)!important}
.bf-wrap{overflow:auto;max-height:560px;border:1px solid var(--vscode-panel-border);border-top:none;padding:4px}
.bf-svg{display:block}
.bf-node rect{fill:var(--vscode-editor-background);stroke:var(--vscode-descriptionForeground);stroke-width:1}
.bf-condition rect{stroke-dasharray:4 2}
.bf-changed rect{stroke:#e0ac00;stroke-width:2}
.bf-del rect{stroke:#e0ac00;stroke-width:2;stroke-dasharray:5 3}
.bf-only-a rect{fill:var(--c-only-a-bg);stroke:var(--c-only-a);stroke-width:2}
.bf-only-b rect{fill:var(--c-only-b-bg);stroke:var(--c-only-b);stroke-width:2}
.bf-t1{font-size:11px;font-weight:700;fill:var(--vscode-foreground);font-family:var(--vscode-font-family)}
.bf-t2{font-size:10px;fill:var(--vscode-descriptionForeground);font-family:var(--vscode-font-family)}
.bf-edge{fill:none;stroke:var(--vscode-descriptionForeground);stroke-width:1.2}
.bf-arrow{fill:var(--vscode-descriptionForeground)}
.bf-elbl{font-size:9px;fill:var(--vscode-descriptionForeground);font-family:var(--vscode-font-family)}
.bf-node{cursor:help}
/* \u2500\u2500 Kinetic-style preview \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
   Values follow Kinetic's own component rules (main.js component styles) and
   palette variables; --interactive is the CPI override sampled from a live page. */
.kin-single{padding:8px}
.kin-col-wrap{min-width:0}
.kin-canvas{--base:#f0f3f5;--interactive:#316b9c;--interactive-44:#3f86c0;--interactive-24:#244f73;--neutral:#fff;--neutral-20:#333;
  --neutral-38:#616161;--neutral-80:#ccc;--neutral-95:#f2f2f2;--nothing:#000;--primary-2485:#d2dee1;--primary-3468:#9bbdc8;
  --primary-2491:#e4ebed;--primary-3495:#eff5f6;--success-4566:#6db7ab;--warning:#ffe199;--error-91:#ffd6d1;
  background:var(--base);color:var(--nothing);font-family:"Source Sans Pro","Source Sans 3","Segoe UI",-apple-system,Helvetica,Arial,sans-serif;
  font-size:12px;padding:14px 16px;max-height:760px;overflow:auto;border:1px solid var(--vscode-panel-border);border-top:none}
.kin-canvas *{box-sizing:border-box}
/* ep-panel-card */
.kin-card{background:var(--primary-2485);border:1px solid var(--primary-3468);border-radius:3px;margin:0 0 10px}
.kin-card-hdr{display:flex;align-items:center;justify-content:space-between;position:relative;padding:4px 15px 4px 50px;min-height:50px;border-bottom:1px solid var(--primary-3468)}
.kin-card.kin-collapsed-card .kin-card-hdr{border-bottom:none}
.kin-chev{position:absolute;left:20px;top:50%;transform:translateY(-50%);color:var(--interactive);display:flex;width:18px}
.kin-chev.kin-collapsed{transform:translateY(-50%) rotate(180deg)}
.kin-card-title{font-size:18px;font-weight:600;line-height:24px;white-space:nowrap;color:var(--nothing)}
.kin-card-hdr-items{display:flex;gap:10px;align-items:center;flex-wrap:wrap;flex:1;justify-content:flex-end;margin-left:16px}
.kin-card-body{padding:20px 20px 0}
.kin-card-grid{padding:0}
.kin-fullscreen{display:flex;justify-content:center}
.kin-fullscreen span{background:var(--primary-3468);color:var(--neutral-20);font-size:14px;padding:2px 18px;display:inline-flex;gap:8px;align-items:center}
.kin-ic{width:16px;height:16px;display:block}
/* metafx-div / metafx-col: rows never wrap, 15px gutters, 30px under a row */
.kin-div{min-width:0}
.kin-row{display:flex;flex-wrap:nowrap;justify-content:flex-start;align-items:stretch;margin:0 -15px 30px}
.kin-col .kin-row:last-child, .kin-card-body>.kin-div:last-child>.kin-row{margin-bottom:10px}
.kin-col{flex:0 1 auto;min-width:0;padding:0 15px}
.kin-group-lbl{display:block;font-size:14px;color:var(--neutral-20);padding-top:5px;margin-bottom:10px;font-weight:400}
.kin-flex{display:flex;flex-wrap:wrap;gap:0 20px;align-items:flex-start}
.kin-flex>*{flex:1 1 180px;min-width:150px}
/* ep-text-box family (kendo floating label) */
.kin-field{margin:0 0 10px}
.kin-multi{display:flex;gap:10px}
.kin-multi>.kin-input{flex:1}
.kin-multi>.kin-narrow{flex:0 0 90px}
.kin-input{position:relative;background:var(--neutral);height:40px;padding:3px 40px 0 10px;box-shadow:0 1px 0 0 var(--interactive)}
.kin-input.kin-ro{background:var(--neutral-95);box-shadow:0 1px 0 0 var(--neutral-80)}
.kin-input.kin-area{height:auto;min-height:132px;background:var(--neutral-95);box-shadow:none;border:1px solid #dfdfdf}
.kin-flabel{font-size:12px;color:var(--neutral-38);line-height:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kin-req{margin-left:3px}
.kin-val{font-size:14px;line-height:19px;min-height:19px;display:flex;justify-content:space-between;gap:6px;overflow:hidden}
.kin-bind{color:#8a96a3;font-size:12px;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kin-num{margin-left:auto}
.kin-icon{position:absolute;right:10px;top:50%;transform:translateY(-50%);color:var(--interactive);display:flex;align-items:center;gap:4px}
.kin-ro .kin-icon{color:var(--neutral-38)}
.kin-navtxt{font-size:12px;white-space:nowrap;color:var(--neutral-38)}
.kin-rownav .kin-input{padding-right:100px}
/* ep-check-box */
.kin-check{position:relative;display:flex;align-items:center;min-height:24px;margin:5px 16px 5px 0}
.kin-cb{width:18px;height:18px;border:2px solid var(--interactive);border-radius:2px;background:var(--neutral);flex-shrink:0}
.kin-cb.kin-ro{border-color:var(--neutral-38)}
.kin-cb-lbl{font-size:14px;margin-left:7px;color:var(--neutral-20)}
.kin-cb.kin-ro + .kin-cb-lbl{color:var(--neutral-38)}
.kin-radios{display:flex;gap:16px;flex-wrap:wrap}
.kin-radio{display:inline-flex;align-items:center;gap:7px;font-size:14px;color:var(--neutral-20)}
.kin-rb{width:18px;height:18px;border:2px solid var(--interactive);border-radius:50%;display:inline-block;background:var(--neutral)}
.kin-rb-on{box-shadow:inset 0 0 0 3px var(--neutral);background:var(--interactive)}
/* ep-button (primary) */
.kin-btn{display:inline-flex;align-items:center;justify-content:center;background:var(--interactive);color:var(--neutral);font-size:14px;padding:6px 18px;white-space:nowrap;margin:5px 10px 5px 5px}
.kin-card-hdr .kin-btn{margin:0}
/* erp-shape / erp-tag */
.kin-shape{display:inline-flex;align-items:center;gap:8px;border:2px solid var(--interactive);border-radius:5px;background:var(--success-4566);min-height:20px;padding:2px 10px 2px 6px;margin:5px 0}
.kin-shape-lbl{font-size:14px;font-weight:600;color:var(--nothing);white-space:nowrap}
.kin-shape::before{content:'';width:16px;height:16px;background:var(--neutral);border:2px solid var(--interactive);border-radius:2px;flex-shrink:0}
.kin-shape-warn{background:var(--warning)}
.kin-shape-err{background:var(--error-91)}
.kin-card-hdr .kin-shape{margin:0}
.kin-label{font-size:14px;padding:4px 0 8px;color:var(--neutral-20)}
/* ep-grid */
.kin-grid-tools{display:flex;align-items:center;gap:14px;padding:6px 20px;color:var(--interactive)}
.kin-gsearch{display:flex;align-items:center;gap:6px;background:var(--neutral);box-shadow:0 1px 0 0 var(--interactive);padding:4px 8px;min-width:170px;font-size:13px;color:var(--neutral-38)}
.kin-grid-scroll{overflow:auto}
.kin-grid{border-collapse:collapse;width:100%;font-size:14px}
.kin-grid th{background:var(--primary-2491);font-weight:600;text-align:left;padding:10px 8px;border-top:1px solid var(--primary-3468);border-bottom:1px solid var(--neutral-80);border-right:1px solid var(--neutral-80);white-space:nowrap}
.kin-grid td{height:24px;background:var(--neutral);border-bottom:1px solid var(--neutral-80);border-right:1px solid var(--neutral-80)}
.kin-grid tr:nth-child(even) td{background:var(--primary-3495)}
.kin-grid .kin-gsel{width:20px;padding:0}
.kin-grid-foot{font-size:11px;color:#8a96a3;font-style:italic;padding:4px 20px}
/* metafx-tabstrip (page tabs as rendered on the live page) */
.kin-tabstrip{margin:0 0 10px}
.kin-tabs{display:flex;gap:8px;margin:0 0 14px;align-items:center}
.kin-tab{padding:8px 16px;font-size:14px;color:var(--interactive);cursor:pointer;border:1px solid transparent;border-radius:3px}
.kin-tab:hover{color:var(--interactive-44)}
.kin-tab-on{color:var(--nothing);background:var(--neutral);border-color:#858585}
.kin-stack>.kin-card{margin-bottom:10px}
.kin-unknown{border:1px dashed #9aa8b0;padding:6px 8px;margin:0 0 10px;background:rgba(255,255,255,.45)}
.kin-unknown-lbl{font-size:13px;color:var(--neutral-38)}
.kin-unknown-lbl span{font-size:11px;opacity:.7;font-family:var(--vscode-editor-font-family)}
.kin-empty{color:var(--neutral-38);font-style:italic;padding:16px;font-size:13px}
.kin-hidden{opacity:.45;outline:1px dashed #8a96a3;outline-offset:1px}
/* diff overlay: yellow border on the changed control only (B side); dashed on A for deleted. No tints. */
.kin-ch{outline:2px solid #e0ac00!important;outline-offset:1px}
.kin-del{outline:2px dashed #e0ac00!important;outline-offset:1px}
.kin-side{background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.04));color:var(--vscode-foreground)}
.wf-legend i.kin-lg-ch{border:2px solid #e0ac00!important;background:none}
.wf-legend i.kin-lg-del{border:2px dashed #e0ac00!important;background:none}
.kin-viewsw{display:inline-flex;border:1px solid var(--vscode-panel-border);border-radius:3px;overflow:hidden}
.kin-vs{padding:2px 10px;cursor:pointer;font-size:11px;color:var(--vscode-descriptionForeground)}
.kin-vs.on{background:var(--vscode-button-background);color:var(--vscode-button-foreground)}

.bf-start rect{fill:var(--vscode-badge-background);stroke:var(--vscode-descriptionForeground)}
.fn-row.open > .fn-row-hdr .chevron{transform:rotate(90deg)}

/* \u2500\u2500 One colour for all text/badges. The only colour in the panel is the yellow
   border on changed controls/nodes in Preview and Flow (plus line-diff backgrounds). \u2500\u2500 */
.fn-badge,.list-badge,.tag,.tag.warn,.tab-badge,.type-tab.active .tab-badge,.chip-count{background:var(--vscode-badge-background)!important;color:var(--vscode-badge-foreground)!important}
.list-dot{background:var(--vscode-descriptionForeground)!important;opacity:.6}
.chip.active{border-bottom-color:var(--vscode-button-background)!important}
.env-label.a,.env-label.b{color:var(--vscode-descriptionForeground)!important}
.diff-col-hdr.a,.diff-col-hdr.b{background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.04))!important;color:var(--vscode-foreground)!important}
.section-lbl,.detail-meta span,.fn-changed,.only-info,.list-delta{color:var(--vscode-descriptionForeground)!important}
.meta-tbl tr.changed td{background:none!important}
.meta-tbl tr.changed td:first-child{font-weight:700}
.va,.vb,.vs{color:inherit!important}
</style>
</head>
<body>

<!-- \u2500\u2500 TOP BAR \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 -->
<div class="top-bar">
  <h1>Compare</h1>
  <div class="picker" id="picker">
    <div class="env-group">
      <span class="env-label a">Env A</span>
      <select id="profileA" onchange="onProfileChange('A')"><option value="">\u2014 profile \u2014</option></select>
      <select id="companyA"><option value="">\u2014 company \u2014</option></select>
    </div>
    <span class="vs-sep">vs</span>
    <div class="env-group">
      <span class="env-label b">Env B</span>
      <select id="profileB" onchange="onProfileChange('B')"><option value="">\u2014 profile \u2014</option></select>
      <select id="companyB"><option value="">\u2014 company \u2014</option></select>
    </div>
    <button class="run-btn" id="runBtn" onclick="runCompare()">Run Compare</button>
  </div>
</div>
<div class="status-bar" id="statusBar"></div>

<!-- \u2500\u2500 TYPE TABS \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 -->
<div class="type-tabs">
  <button class="type-tab active" id="tab-functions" onclick="switchTab('functions',this)">
    Functions <span class="tab-badge" id="fnBadge">\u2014</span>
  </button>
  <button class="type-tab" id="tab-bpm" onclick="switchTab('bpm',this)">
    BPMs <span class="tab-badge" id="bpmBadge">\u2014</span>
  </button>
  <button class="type-tab" id="tab-layers" onclick="switchTab('layers',this)">
    Layers <span class="tab-badge" id="layersBadge">\u2014</span>
  </button>
</div>

<!-- \u2500\u2500 FUNCTIONS PANE \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 -->
<div class="type-pane active" id="pane-functions">
  <div class="summary" id="fnSummary"></div>
  <div class="filter-bar"><input class="search" id="fnSearch" placeholder="Search libraries\u2026" oninput="fnApply()"></div>
  <div class="split-grid">
    <div class="list-col" id="fnList"></div>
    <div class="detail-col" id="fnDetail"><div class="empty-state"><span>Run a compare to begin</span></div></div>
  </div>
</div>

<!-- \u2500\u2500 BPM PANE \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 -->
<div class="type-pane" id="pane-bpm">
  <div class="load-prompt" id="bpmPrompt">
    <button onclick="loadBpm()">Load BPM Compare</button>
    <span>Method + data directives, widgets and code, from both environments</span>
  </div>
  <div style="display:none;flex-direction:column;flex:1;overflow:hidden" id="bpmMain">
    <div class="summary" id="bpmSummary"></div>
    <div class="filter-bar">
      <input class="search" id="bpmSearch" placeholder="Search services / methods / directives\u2026" oninput="bpmApply()">
      <select id="bpmSource" onchange="bpmApply()"><option value="">All sources</option><option value="BO">Method directives</option><option value="DB">Data directives</option><option value="DQ">UBAQ directives</option></select>
      <label class="fb-chk"><input type="checkbox" id="bpmHideDisabled" onchange="bpmApply()"> Hide disabled</label>
      <label class="fb-chk"><input type="checkbox" id="bpmCodeOnly" onchange="bpmApply()"> Code changes only</label>
    </div>
    <div class="split-grid">
      <div class="list-col" id="bpmList"></div>
      <div class="detail-col" id="bpmDetail"><div class="empty-state"><span>Select a service</span></div></div>
    </div>
  </div>
</div>

<!-- \u2500\u2500 LAYERS PANE \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 -->
<div class="type-pane" id="pane-layers">
  <div class="load-prompt" id="layersPrompt">
    <button onclick="loadLayers()">Load Layers Compare</button>
    <span>Custom layers only (system/base excluded) \u2014 content loads per layer on click</span>
  </div>
  <div style="display:none;flex-direction:column;flex:1;overflow:hidden" id="layersMain">
    <div class="summary" id="layersSummary"></div>
    <div class="filter-bar"><input class="search" id="layersSearch" placeholder="Search apps / layers\u2026" oninput="layersApply()"></div>
    <div class="split-grid">
      <div class="list-col" id="layersList"></div>
      <div class="detail-col" id="layersDetail"><div class="empty-state"><span>Select an app to diff</span></div></div>
    </div>
  </div>
</div>

<script>
const vscode = acquireVsCodeApi();
vscode.postMessage({ command: 'ready' });

// \u2500\u2500 STATE \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
let PROFILES  = [];
let FN_DATA   = null;
let BPM_DATA  = null;
let LY_DATA   = null;
let FN_FILTER = 'all', FN_SEL = null;
let BPM_FILTER= 'all', BPM_SEL= null;
let LY_FILTER = 'all', LY_SEL = null;
let ACTIVE_TAB= 'functions';
let BPM_LOADED = false, LY_LOADED = false;
// Separate in-flight flags: the LOADED flags only flip on success, so without
// these a double-click fired two concurrent full fetches.
let BPM_LOADING = false, LY_LOADING = false;
let LAST_RUN   = null; // {profileA, companyA, profileB, companyB}
let LAYER_LIST_CACHE    = {}; // appId -> { layersA, layersB }
let LAYER_CONTENT_CACHE = {}; // appId::layerKey -> { normA, normB, same } | { loading } | { error }
let LAYER_OBJECTS       = {}; // appId::layerKey::a/b -> layer descriptor
let PENDING_DIFF        = null; // { appId, layerKey } -- open native diff once content loads

// \u2500\u2500 HELPERS \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
// For values interpolated into a JS string literal inside an on* attribute.
// esc() alone is not enough there: it leaves ' untouched, so a layer or
// function named "Bob's Layer" closed the literal early and killed the handler
// (or worse, injected). Backslash-escape for the JS layer first, then HTML-escape
// for the attribute layer \u2014 the browser undoes them in the reverse order.
function jsAttr(s){
  return esc(String(s).replace(/\\\\/g,'\\\\\\\\').replace(/'/g,"\\\\'").replace(/\\r?\\n/g,'\\\\n'));
}
// Only treat genuinely blob-like strings as binary. The old 20-char threshold
// misclassified ordinary alphanumeric layer names (e.g. "CustomerPortalLayerV2"),
// collapsing every such layer onto its TypeCode key and silently dropping rows.
function looksLikeBinary(s) { return !!s && s.length > 64 && /^[A-Za-z0-9+/]+=*$/.test(s); }
// Stable cross-env identity for a layer. Prefer LayerName (stable) over
// LayerDescription (often version-stamped per save, so the same logical layer
// has different descriptions in each environment), then qualify with Company
// and DeviceType so same-named layers in different scopes never collide.
function layerBaseName(l) {
  const n = l.LayerName;        if (n && !looksLikeBinary(n)) return n;
  const d = l.LayerDescription; if (d && !looksLikeBinary(d)) return d;
  return l.TypeCode || '?';
}
// Key every layer row uniquely \u2014 residual duplicates (e.g. published + WIP
// rows of the same layer) get a #2/#3 suffix instead of overwriting each
// other during Map construction. Deterministic for a given input array, so
// the keys built in layerListReady match the ones built in renderLayerList.
// Placeholder rows with no identity and no content occasionally come back from
// GetLayers \u2014 hide them; they render as "?" and waste a content fetch per click.
// (GetLayers is a method call, not an OData entity set, so there is no
// server-side $filter \u2014 filtering here costs nothing since the rows already
// arrived in the same response.)
function isBlankLayer(l) {
  return !l.LayerName && !l.LayerDescription && !l.Content && !l.HasDraftContent;
}
function layerEntries(layers) {
  const used = new Map();
  // Suffix assignment must not depend on the order the server happened to
  // return rows in. If env A returned [published, wip] and env B returned
  // [wip, published], "#2" landed on a different logical layer per side and
  // the two environments got paired against the wrong counterparts. Sorting on
  // a stable discriminator first makes both sides number duplicates the same.
  // (filter() already copied, so this sort does not disturb the cached array.)
  const rows = (layers || []).filter(l => !isBlankLayer(l));
  rows.sort((x, y) =>
    layerBaseName(x).localeCompare(layerBaseName(y))
    || String(x.Company || '').localeCompare(String(y.Company || ''))
    || String(x.DeviceType || '').localeCompare(String(y.DeviceType || ''))
    || String(x.LayerDescription || '').localeCompare(String(y.LayerDescription || ''))
    || String(x.TypeCode || '').localeCompare(String(y.TypeCode || ''))
    || (x.IsPublished === y.IsPublished ? 0 : x.IsPublished ? -1 : 1));
  return rows.map(l => {
    let key = [layerBaseName(l), l.Company || '', l.DeviceType || ''].filter(Boolean).join(' \xB7 ');
    const n = used.get(key) || 0;
    used.set(key, n + 1);
    if (n > 0) key += ' #' + (n + 1);
    return { key: key, layer: l };
  });
}
function setStatus(text){ document.getElementById('statusBar').textContent = text || ''; }

// \u2500\u2500 PROFILES \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
function populateProfiles(profiles, activeProfile, activeCompany) {
  PROFILES = profiles;
  const sels = [['profileA','companyA'], ['profileB','companyB']];
  sels.forEach(([pid, cid]) => {
    const pSel = document.getElementById(pid);
    pSel.innerHTML = '<option value="">\u2014 profile \u2014</option>';
    for (const p of profiles) {
      const opt = document.createElement('option');
      opt.value = opt.textContent = p.name;
      pSel.appendChild(opt);
    }
  });
  // Pre-select active profile on both sides
  if (activeProfile) {
    document.getElementById('profileA').value = activeProfile;
    document.getElementById('profileB').value = activeProfile;
    populateCompanies('A', activeProfile, activeCompany);
    populateCompanies('B', activeProfile, '');
  }
}

function populateCompanies(side, profileName, preferCompany) {
  const p = PROFILES.find(x => x.name === profileName);
  const sel = document.getElementById('company' + side);
  sel.innerHTML = '<option value="">\u2014 company \u2014</option>';
  if (!p) return;
  for (const c of p.companies) {
    const opt = document.createElement('option');
    opt.value = opt.textContent = c;
    sel.appendChild(opt);
  }
  if (preferCompany && p.companies.includes(preferCompany)) sel.value = preferCompany;
  else if (p.companies.length) sel.value = p.companies[0];
}

function onProfileChange(side) {
  const pName = document.getElementById('profile' + side).value;
  populateCompanies(side, pName, '');
}

// \u2500\u2500 TAB SWITCH \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
function switchTab(tab, btn) {
  document.querySelectorAll('.type-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.type-pane').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('pane-' + tab).classList.add('active');
  ACTIVE_TAB = tab;
}

// \u2500\u2500 RUN COMPARE \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
function runCompare() {
  const profileA = document.getElementById('profileA').value;
  const companyA = document.getElementById('companyA').value;
  const profileB = document.getElementById('profileB').value;
  const companyB = document.getElementById('companyB').value;
  if (!profileA || !companyA || !profileB || !companyB) {
    setStatus('Select both profiles and companies before running');
    return;
  }
  LAST_RUN = { profileA, companyA, profileB, companyB };
  BPM_LOADED = false; LY_LOADED = false;
  BPM_LOADING = false; LY_LOADING = false;
  LAYER_LIST_CACHE = {}; LAYER_CONTENT_CACHE = {}; LAYER_OBJECTS = {}; PENDING_DIFF = null;
  // Reset BPM + layers back to load-prompt
  document.getElementById('bpmPrompt').style.display = '';
  document.getElementById('bpmMain').style.display   = 'none';
  document.getElementById('layersPrompt').style.display = '';
  document.getElementById('layersMain').style.display   = 'none';
  document.getElementById('runBtn').disabled = true;
  setStatus('Connecting\u2026');
  vscode.postMessage({ command: 'runCompare', profileA, companyA, profileB, companyB });
}

function loadBpm() {
  if (!LAST_RUN) { setStatus('Run a compare first'); return; }
  if (BPM_LOADED || BPM_LOADING) return;
  BPM_LOADING = true;
  document.getElementById('bpmPrompt').style.display = 'none';
  document.getElementById('bpmMain').style.display   = 'flex';
  document.getElementById('bpmDetail').innerHTML     = '<div class="empty-state"><span>Loading BPM data\u2026</span></div>';
  setStatus('Fetching BPMs\u2026');
  vscode.postMessage({ command: 'runBpmCompare', ...LAST_RUN });
}

function loadLayers() {
  if (!LAST_RUN) { setStatus('Run a compare first'); return; }
  if (LY_LOADED || LY_LOADING) return;
  LY_LOADING = true;
  document.getElementById('layersPrompt').style.display = 'none';
  document.getElementById('layersMain').style.display   = 'flex';
  document.getElementById('layersDetail').innerHTML     = '<div class="empty-state"><span>Loading app list\u2026</span></div>';
  setStatus('Fetching app list\u2026');
  vscode.postMessage({ command: 'runLayersCompare', ...LAST_RUN });
}

// \u2500\u2500 MESSAGE HANDLER \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
window.addEventListener('message', ({ data: msg }) => {
  switch (msg.command) {
    case 'profiles':
      populateProfiles(msg.data, msg.activeProfile, msg.activeCompany);
      break;
    case 'compareStarted':
      FN_DATA = BPM_DATA = LY_DATA = null;
      FN_SEL = BPM_SEL = LY_SEL = null;
      document.getElementById('fnList').innerHTML = '';
      document.getElementById('fnDetail').innerHTML = '<div class="empty-state"><span>Loading\u2026</span></div>';
      document.getElementById('fnSummary').innerHTML = '';
      document.getElementById('fnBadge').textContent = '\u2026';
      break;
    case 'status':
      setStatus(msg.text);
      break;
    case 'functionsReady':
      document.getElementById('runBtn').disabled = false;
      setStatus('');
      FN_DATA = msg.data;
      document.getElementById('fnBadge').textContent = FN_DATA.meta.total;
      renderFnSummary(); fnApply();
      break;
    case 'bpmReady':
      BPM_LOADED = true; BPM_LOADING = false;
      setStatus('');
      BPM_DATA = msg.data;
      document.getElementById('bpmBadge').textContent = BPM_DATA.total;
      renderBpmSummary(); bpmApply();
      break;
    case 'layersReady':
      LY_LOADED = true; LY_LOADING = false;
      setStatus('');
      LY_DATA = msg.data;
      document.getElementById('layersBadge').textContent = LY_DATA.total;
      renderLayersSummary(); layersApply();
      document.getElementById('layersDetail').innerHTML = '<div class="empty-state"><span>Select an app to view its layers</span></div>';
      break;
    case 'layerListLoading':
      if (LY_SEL === msg.appId)
        document.getElementById('layersDetail').innerHTML = '<div class="empty-state"><span>Loading layers\u2026</span></div>';
      break;
    case 'layerListReady': {
      for (const e of layerEntries(msg.layersA)) LAYER_OBJECTS[msg.appId + '::' + e.key + '::a'] = e.layer;
      for (const e of layerEntries(msg.layersB)) LAYER_OBJECTS[msg.appId + '::' + e.key + '::b'] = e.layer;
      LAYER_LIST_CACHE[msg.appId] = { layersA: msg.layersA, layersB: msg.layersB, errorA: msg.errorA, errorB: msg.errorB };
      if (LY_SEL === msg.appId) renderLayerList(msg.appId);
      break;
    }
    case 'layerListError':
      if (LY_SEL === msg.appId)
        document.getElementById('layersDetail').innerHTML = \`<div class="err-banner">Error: \${esc(msg.message)}</div>\`;
      break;
    case 'layerContentLoading':
      LAYER_CONTENT_CACHE[\`\${msg.appId}::\${msg.layerKey}\`] = { loading: true };
      break;
    case 'layerContentReady': {
      LAYER_CONTENT_CACHE[\`\${msg.appId}::\${msg.layerKey}\`] = { normA: msg.normA, normB: msg.normB, same: msg.same };
      // Surgically update the body div if it's in the DOM
      const bodyEl = document.getElementById('lrb_' + safeId(msg.appId + '_' + msg.layerKey));
      if (bodyEl) {
        const inA = !!LAYER_OBJECTS[\`\${msg.appId}::\${msg.layerKey}::a\`];
        const inB = !!LAYER_OBJECTS[\`\${msg.appId}::\${msg.layerKey}::b\`];
        bodyEl.innerHTML = renderLayerRowBody(\`\${msg.appId}::\${msg.layerKey}\`, inA, inB, LAST_RUN.profileA, LAST_RUN.profileB);
      }
      // Auto-open native diff if pending
      if (PENDING_DIFF && PENDING_DIFF.appId === msg.appId && PENDING_DIFF.layerKey === msg.layerKey) {
        PENDING_DIFF = null;
        sendDiff(msg.normA||'', msg.normB||'', msg.layerKey.replace(/[^a-zA-Z0-9._-]/g,'_')+'.json', LAST_RUN?.profileA, LAST_RUN?.profileB, msg.appId);
      }
      break;
    }
    case 'layerContentError':
      LAYER_CONTENT_CACHE[\`\${msg.appId}::\${msg.layerKey}\`] = { error: msg.message };
      { const bodyEl2 = document.getElementById('lrb_' + safeId(msg.appId + '_' + msg.layerKey));
        if (bodyEl2) bodyEl2.innerHTML = \`<div class="only-info" style="color:var(--c-only-a)">Error: \${esc(msg.message)}</div>\`; }
      break;
    case 'applyFnStarted':
      setStatus(\`Applying \${msg.libraryId}.\${msg.functionId}\u2026\`);
      break;
    case 'applyFnStatus':
      setStatus(msg.text);
      break;
    case 'applyFnCancelled':
      setStatus('');
      break;
    case 'applyFnDone':
      setStatus(\`Applied \${msg.functionId} \u2014 re-run compare to refresh this view\`);
      break;
    case 'applyFnError':
      setStatus('Apply failed: ' + msg.message);
      break;
    case 'error':
      document.getElementById('runBtn').disabled = false;
      setStatus('Error: ' + msg.message);
      // Put the failed tab back to its load prompt. Leaving it on a permanent
      // "Loading\u2026" pane with the retry button hidden meant the only way back
      // was re-running the whole comparison.
      if (msg.tab === 'bpm') {
        BPM_LOADING = false;
        document.getElementById('bpmPrompt').style.display = '';
        document.getElementById('bpmMain').style.display   = 'none';
      }
      if (msg.tab === 'layers') {
        LY_LOADING = false;
        document.getElementById('layersPrompt').style.display = '';
        document.getElementById('layersMain').style.display   = 'none';
      }
      break;
  }
});

// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
// FUNCTIONS TAB
// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550

function renderFnSummary() {
  const c = FN_DATA.meta.counts, m = FN_DATA.meta;
  const ea = m.env_a_name, eb = m.env_b_name;
  document.getElementById('fnSummary').innerHTML =
    chip('all',    'chip-all',   'All',               'fnFilter', m.total) +
    chip('match',  'chip-match', 'Match',             'fnFilter', c.match) +
    chip('diff',   'chip-diff',  'Different',         'fnFilter', c.diff) +
    chip('only-a', 'chip-only-a', \`Only in \${ea}\`,  'fnFilter', c['only-a']) +
    chip('only-b', 'chip-only-b', \`Only in \${eb}\`,  'fnFilter', c['only-b']);
}
function fnFilter(f, el) { FN_FILTER = f; document.querySelectorAll('[data-chip="fnFilter"]').forEach(c=>c.classList.remove('active')); el.classList.add('active'); fnApply(); }
function fnApply() {
  if (!FN_DATA) return;
  const q = (document.getElementById('fnSearch').value || '').toLowerCase();
  const items = FN_DATA.libraries.filter(l => (FN_FILTER === 'all' || l.status === FN_FILTER) && (!q || l.libID.toLowerCase().includes(q)));
  const lm = { match:'MATCH', diff:'DIFF', 'only-a': FN_DATA.meta.env_a_name, 'only-b': FN_DATA.meta.env_b_name };
  document.getElementById('fnList').innerHTML = items.length
    ? items.map(l => {
        const delta = l.fnDiffs.filter(f => f.status !== 'match').length;
        return \`<div class="list-item s-\${l.status} \${l.libID===FN_SEL?'active':''}" onclick="fnSelect('\${jsAttr(l.libID)}')">
          <div class="list-dot"></div>
          <span class="list-name" title="\${esc(l.libID)}">\${esc(l.libID)}</span>
          \${delta ? \`<span class="list-delta">\${delta} diff</span>\` : ''}
          <span class="list-badge">\${lm[l.status]||l.status}</span>
        </div>\`;
      }).join('')
    : '<div class="no-results">No libraries match</div>';
}
function fnSelect(libID) {
  FN_SEL = libID;
  document.querySelectorAll('#fnList .list-item').forEach(el => el.classList.toggle('active', el.querySelector('.list-name')?.title === libID));
  const lib = FN_DATA.libraries.find(l => l.libID === libID);
  if (lib) renderFnDetail(lib);
}

function renderFnDetail(lib) {
  const ea = FN_DATA.meta.env_a_name, eb = FN_DATA.meta.env_b_name;
  const sc = { match:'var(--c-match)', diff:'var(--c-diff)', 'only-a':'var(--c-only-a)', 'only-b':'var(--c-only-b)' };
  const sl = { match:'Match', diff:'~ Different', 'only-a':\`Only in \${ea}\`, 'only-b':\`+ Only in \${eb}\` };
  let html = \`<div class="detail-hdr">
    <div class="detail-title">\${esc(lib.libID)}</div>
    <div class="detail-meta">
      <span style="color:\${sc[lib.status]}">\${sl[lib.status]}</span>
      <span>| \${lib.fnDiffs.length} function\${lib.fnDiffs.length!==1?'s':''}</span>
      <span style="color:\${lib.inA?'var(--c-only-a)':'var(--vscode-descriptionForeground)'}">\${ea}</span>
      <span style="color:\${lib.inB?'var(--c-only-b)':'var(--vscode-descriptionForeground)'}">\${eb}</span>
    </div>
  </div>\`;
  html += renderLibInfoPanel(lib, ea, eb);
  html += '<div class="fn-section">';
  const groups = [{k:'diff',l:'Different',c:'var(--c-diff)'},{k:'only-a',l:\`Only in \${ea}\`,c:'var(--c-only-a)'},{k:'only-b',l:\`Only in \${eb}\`,c:'var(--c-only-b)'},{k:'match',l:'Matching',c:'var(--c-match)'}];
  for (const g of groups) {
    const fns = lib.fnDiffs.filter(f => f.status === g.k);
    if (!fns.length) continue;
    html += \`<div class="section-lbl" style="color:\${g.c}">\${g.l} (\${fns.length})</div>\`;
    for (const fn of fns) html += renderFnRow(fn, lib.libID, ea, eb);
  }
  html += '</div>';
  document.getElementById('fnDetail').innerHTML = html;
}

function renderLibInfoPanel(lib, ea, eb) {
  const hasDiff = lib.libDiff?.hasDiff;
  const ld = lib.libDiff || {};
  const refKeys  = ['libs','assemblies','services','tables'];
  const metaKeys = ['DirectDBAccess','AllowCustomCodeFunctions','AllowCustomCodeWidgets','Frozen','Disabled'];
  const infoKeys = ['Description','Owner','Revision','EpicorVersion','Mode','Notes','Package','PackageVersion','Publisher','LockedBy','LockedOn','DebugMode','DumpSources','AdvTracing'];
  const lid = 'li_' + CSS.escape(lib.libID);
  const refsDiff = refKeys.some(k => ld[k] && !ld[k].same);
  const metaDiff = metaKeys.some(k => ld[k] && !ld[k].same);

  let html = \`<div class="lib-info-wrap">
    <div class="lib-info-toggle" onclick="toggleEl('\${lid}','\${lid}_chev')">
      <span class="lib-info-label">
        Library Info\${hasDiff ? ' *' : ''}
        \${hasDiff ? \`<span style="color:var(--c-diff);font-size:9px">has differences</span>\` : \`<span style="color:var(--vscode-descriptionForeground);font-size:9px">click to expand</span>\`}
      </span>
      <span class="chevron \${hasDiff?'open':''}" id="\${lid}_chev"></span>
    </div>
    <div id="\${lid}" style="display:\${hasDiff?'block':'none'};border-top:1px solid var(--vscode-panel-border)">
      <div class="tabs">
        <button class="tab active" onclick="switchLibTab(this,'\${lid}','refs')">References\${refsDiff?' *':''}</button>
        <button class="tab"        onclick="switchLibTab(this,'\${lid}','settings')">Settings\${metaDiff?' *':''}</button>
        <button class="tab"        onclick="switchLibTab(this,'\${lid}','info')">Info</button>
      </div>\`;

  // REFS
  html += \`<div class="pane active" data-libtab="\${lid}" data-tab="refs">\`;
  for (const k of refKeys) {
    const v = ld[k]; if (!v) continue;
    if (v.same) {
      const items = (v.a||'').split('\\n').filter(Boolean); if (!items.length) continue;
      const sid = \`\${lid}_\${k}\`;
      html += \`<div class="ref-group"><div class="ref-group-hdr" onclick="toggleEl('\${sid}','\${sid}_chev')">
        <span class="ref-group-lbl">\${k}</span>
        <span style="font-size:9px;color:var(--c-match)">match (\${items.length})</span>
        <span class="chevron" id="\${sid}_chev"></span></div>
        <div id="\${sid}" style="display:none"><table class="meta-tbl"><tbody>\${items.map(i=>\`<tr><td colspan="2" class="vs">\${esc(i)}</td></tr>\`).join('')}</tbody></table></div></div>\`;
    } else {
      html += \`<div class="ref-group"><div class="ref-group-hdr"><span class="ref-group-lbl">\${k}</span><span style="font-size:9px;color:var(--c-diff)"> * different</span></div>\${inlineListDiff(v.a,v.b,ea,eb)}</div>\`;
    }
  }
  html += '</div>';

  // SETTINGS
  html += \`<div class="pane" data-libtab="\${lid}" data-tab="settings"><table class="meta-tbl"><thead><tr><th>Field</th><th style="color:var(--c-only-a)">\${ea}</th><th style="color:var(--c-only-b)">\${eb}</th></tr></thead><tbody>\`;
  for (const k of metaKeys) { const v = ld[k]; if(!v) continue; html += \`<tr \${!v.same?'class="changed"':''}><td>\${k}</td><td class="\${v.same?'vs':'va'}">\${esc(v.a||'\u2014')}</td><td class="\${v.same?'vs':'vb'}">\${esc(v.b||'\u2014')}</td></tr>\`; }
  html += '</tbody></table></div>';

  // INFO
  html += \`<div class="pane" data-libtab="\${lid}" data-tab="info">
    <div style="padding:4px 12px;font-size:9px;color:var(--vscode-descriptionForeground);border-bottom:1px solid var(--vscode-panel-border);background:var(--vscode-sideBarSectionHeader-background,rgba(255,255,255,.03))">Informational only \u2014 differences here do not affect library status</div>
    <table class="meta-tbl"><thead><tr><th>Field</th><th style="color:var(--c-only-a)">\${ea}</th><th style="color:var(--c-only-b)">\${eb}</th></tr></thead><tbody>\`;
  for (const k of infoKeys) { const v = ld[k]; if(!v) continue; html += \`<tr><td>\${k}</td><td style="\${!v.same?'color:var(--c-only-a);opacity:.7':''}" class="\${v.same?'vs':''}">\${esc(v.a||'\u2014')}</td><td style="\${!v.same?'color:var(--c-only-b);opacity:.7':''}" class="\${v.same?'vs':''}">\${esc(v.b||'\u2014')}</td></tr>\`; }
  html += '</tbody></table></div>';

  html += '</div></div>';
  return html;
}

function renderFnRow(fn, libID, ea, eb) {
  const sc = { match:'var(--c-match)', diff:'var(--c-diff)', 'only-a':'var(--c-only-a)', 'only-b':'var(--c-only-b)' };
  const sb = { match:'MATCH', diff:'DIFF', 'only-a': ea, 'only-b': eb };
  const changed = fn.fields ? Object.entries(fn.fields).filter(([k,v])=>k!=='hasDiff'&&typeof v==='object'&&!v.same).map(([k])=>k) : [];
  const id = 'fn_' + CSS.escape(libID + '_' + fn.fnID);
  // Only offer Apply where it can actually work: the wrapper updates an
  // existing function row, so only-in-one-environment functions are excluded
  // (they need creating on the target first), as are already-matching ones.
  const applyBtns = fn.status === 'diff'
    ? \`<button class="open-diff-btn" title="Copy this function's code to \${esc(eb)}" onclick="event.stopPropagation();applyFn('\${jsAttr(libID)}','\${jsAttr(fn.fnID)}','aToB')">-> \${esc(eb)}</button>\`
      + \`<button class="open-diff-btn" title="Copy this function's code to \${esc(ea)}" onclick="event.stopPropagation();applyFn('\${jsAttr(libID)}','\${jsAttr(fn.fnID)}','bToA')">-> \${esc(ea)}</button>\`
    : '';
  return \`<div class="fn-row" id="\${id}">
    <div class="fn-row-hdr" onclick="toggleFn('\${id}')">
      <span class="fn-badge" style="background:\${sc[fn.status]}22;color:\${sc[fn.status]}">\${sb[fn.status]}</span>
      <span class="fn-name">\${esc(fn.fnID)}</span>
      \${changed.length?\`<span class="fn-changed">\${changed.join(', ')}</span>\`:''}
      <button class="open-diff-btn" title="Open in VS Code diff editor" onclick="event.stopPropagation();openFnDiff('\${jsAttr(libID)}','\${jsAttr(fn.fnID)}')">Diff</button>
      \${applyBtns}
      <span class="chevron"></span>
    </div>
    <div class="fn-body">\${renderFnBody(fn, ea, eb)}</div>
  </div>\`;
}

function renderFnBody(fn, ea, eb) {
  if (fn.status === 'match') {
    const fid = esc(fn.fnID);
    return \`<div class="tabs"><button class="tab active" onclick="switchFnTab(this,'\${fid}','code')">Code</button><button class="tab" onclick="switchFnTab(this,'\${fid}','sig')">Signature</button><button class="tab" onclick="switchFnTab(this,'\${fid}','meta')">Metadata</button></div>
      <div class="pane active" data-fn="\${fid}" data-tab="code">
        <div style="font-family:var(--vscode-editor-font-family);font-size:calc(var(--vscode-editor-font-size,13px) - 1px);padding:10px 14px;max-height:400px;overflow-y:auto;white-space:pre-wrap;word-break:break-all;color:var(--vscode-descriptionForeground)">\${esc(fn.fa?._code||fn.fb?._code||'')}</div>
      </div>
      <div class="pane" data-fn="\${fid}" data-tab="sig">\${renderSigPane(fn,ea,eb)}</div>
      <div class="pane" data-fn="\${fid}" data-tab="meta">\${renderMetaPane(fn,ea,eb)}</div>\`;
  }
  if (fn.status === 'only-a' || fn.status === 'only-b') {
    const f = fn.fa || fn.fb, env = fn.status==='only-a'?ea:eb, fid = esc(fn.fnID);
    const envColor = fn.status==='only-a'?'var(--c-only-a)':'var(--c-only-b)';
    const synth = fn.status==='only-a'
      ? { fields:{ Inputs:{params_a:f?._sig?.inputs||[],params_b:[],same:false}, Outputs:{params_a:f?._sig?.outputs||[],params_b:[],same:false} }, fa:f, fb:null }
      : { fields:{ Inputs:{params_a:[],params_b:f?._sig?.inputs||[],same:false}, Outputs:{params_a:[],params_b:f?._sig?.outputs||[],same:false} }, fa:null, fb:f };
    const synthMeta = { fields:{}, fa:fn.status==='only-a'?f:null, fb:fn.status==='only-b'?f:null };
    for (const k of ['Description','Kind','RequireTransaction','SingleRowMode','Private','Disabled']) {
      const val = String(f?.[k]??'');
      synthMeta.fields[k] = fn.status==='only-a'?{a:val,b:'\u2014',same:false}:{a:'\u2014',b:val,same:false};
    }
    return \`<div class="tabs"><button class="tab active" onclick="switchFnTab(this,'\${fid}','code')">Code</button><button class="tab" onclick="switchFnTab(this,'\${fid}','sig')">Signature</button><button class="tab" onclick="switchFnTab(this,'\${fid}','meta')">Metadata</button></div>
      <div class="pane active" data-fn="\${fid}" data-tab="code">
        <div style="padding:4px 12px;font-size:9px;color:\${envColor};border-bottom:1px solid var(--vscode-panel-border)">Only exists in \${env}</div>
        <div style="font-family:var(--vscode-editor-font-family);font-size:calc(var(--vscode-editor-font-size,13px)-1px);padding:10px 14px;max-height:400px;overflow-y:auto;white-space:pre-wrap;word-break:break-all">\${esc(f?._code||'')}</div>
      </div>
      <div class="pane" data-fn="\${fid}" data-tab="sig">\${renderSigPane(synth,ea,eb)}</div>
      <div class="pane" data-fn="\${fid}" data-tab="meta">\${renderMetaPane(synthMeta,ea,eb)}</div>\`;
  }
  const fid = esc(fn.fnID);
  const codeDiff = !fn.fields?.Code?.same || !fn.fields?.Usings?.same;
  const sigDiff  = !fn.fields?.Inputs?.same || !fn.fields?.Outputs?.same;
  const metaDiff = ['Description','Kind','RequireTransaction','SingleRowMode','Private','Disabled'].some(k=>fn.fields?.[k]&&!fn.fields[k].same);
  return \`<div class="tabs">
    <button class="tab active" onclick="switchFnTab(this,'\${fid}','code')">Code\${codeDiff?' *':''}</button>
    <button class="tab"        onclick="switchFnTab(this,'\${fid}','sig')">Signature\${sigDiff?' *':''}</button>
    <button class="tab"        onclick="switchFnTab(this,'\${fid}','meta')">Metadata\${metaDiff?' *':''}</button>
  </div>
  <div class="pane active" data-fn="\${fid}" data-tab="code">
    \${sideBySide(fn.fields?.Code?.a||'',fn.fields?.Code?.b||'',ea,eb)}
    \${!fn.fields?.Usings?.same?\`<div style="padding:4px 12px;font-size:9px;color:var(--vscode-descriptionForeground);border-top:1px solid var(--vscode-panel-border)">USINGS</div>\${sideBySide(fn.fields.Usings.a||'',fn.fields.Usings.b||'',ea,eb)}\`:''}
  </div>
  <div class="pane" data-fn="\${fid}" data-tab="sig">\${renderSigPane(fn,ea,eb)}</div>
  <div class="pane" data-fn="\${fid}" data-tab="meta">\${renderMetaPane(fn,ea,eb)}</div>\`;
}

function renderSigPane(fn, ea, eb) {
  function tbl(label, pA, pB) {
    const names = [...new Set([...(pA||[]).map(p=>p.name),...(pB||[]).map(p=>p.name)])];
    const mA = Object.fromEntries((pA||[]).map(p=>[p.name,p]));
    const mB = Object.fromEntries((pB||[]).map(p=>[p.name,p]));
    return \`<div class="sig-sec-lbl">\${label}</div><table class="meta-tbl"><thead><tr><th>#</th><th>Name</th><th style="color:var(--c-only-a)">\${ea} Type</th><th style="color:var(--c-only-b)">\${eb} Type</th></tr></thead><tbody>\${
      names.map((name,i)=>{const pa=mA[name],pb=mB[name],same=pa&&pb&&pa.type===pb.type;
        return \`<tr \${!same?'class="changed"':''}><td style="color:var(--vscode-descriptionForeground)">\${i+1}</td><td>\${esc(name)}</td><td class="\${pa?(same?'vs':'va'):'va'}">\${pa?esc(pa.type):'\u2014'}</td><td class="\${pb?(same?'vs':'vb'):'vb'}">\${pb?esc(pb.type):'\u2014'}</td></tr>\`;
      }).join('')
    }</tbody></table>\`;
  }
  return tbl('Inputs', fn.fields?.Inputs?.params_a, fn.fields?.Inputs?.params_b) +
         tbl('Outputs', fn.fields?.Outputs?.params_a, fn.fields?.Outputs?.params_b);
}

function renderMetaPane(fn, ea, eb) {
  const keys = ['Description','Kind','RequireTransaction','SingleRowMode','Private','Disabled'];
  return \`<table class="meta-tbl"><thead><tr><th>Field</th><th style="color:var(--c-only-a)">\${ea}</th><th style="color:var(--c-only-b)">\${eb}</th></tr></thead><tbody>\${
    keys.map(k=>{ const f=fn.fields?.[k]; if(!f) return '';
      return \`<tr \${!f.same?'class="changed"':''}><td>\${k}</td><td class="\${f.same?'vs':'va'}">\${esc(f.a||'\u2014')}</td><td class="\${f.same?'vs':'vb'}">\${esc(f.b||'\u2014')}</td></tr>\`;
    }).join('')
  }</tbody></table>\`;
}

// \u2500\u2500 Unified native diff helpers \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// diffId scopes the temp files (library / app / BPM method) so two items that
// share a filename under different parents don't collide on disk.
function sendDiff(cA, cB, fileName, lA, lB, diffId) {
  vscode.postMessage({ command: 'openNativeDiff',
    contentA: cA, contentB: cB, diffId: diffId || '',
    fileName: fileName, labelA: lA || 'A', labelB: lB || 'B' });
}
function applyFn(libraryId, functionId, direction) {
  vscode.postMessage({ command: 'applyFunction', libraryId, functionId, direction, ...LAST_RUN });
}
function openFnDiff(libId, fnId) {
  const lib = (FN_DATA?.libraries||[]).find(l=>l.libID===libId);
  const fn  = (lib?.fnDiffs||[]).find(f=>f.fnID===fnId);
  if (!fn) return;
  sendDiff(fn.fa?._code||'', fn.fb?._code||'', fnId+'.cs', LAST_RUN?.profileA, LAST_RUN?.profileB, libId);
}
// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
// SHARED DIFF RENDERING
// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550

function sideBySide(textA, textB, labelA, labelB) {
  const linesA = textA.split('\\n'), linesB = textB.split('\\n');
  const diff = lcs(linesA, linesB);
  let cells = '', nA = 1, nB = 1;
  for (const d of diff) {
    if (d.t === 'skip') {
      cells += \`<div class="diff-cell skip"><span class="ln">\${nA}\u2013\${nA+d.countA-1}</span>\${esc(d.v)}</div><div class="diff-cell skip"><span class="ln">\${nB}\u2013\${nB+d.countB-1}</span>\${esc(d.v)}</div>\`;
      nA += d.countA; nB += d.countB;
    } else if (d.t === '=') {
      cells += \`<div class="diff-cell ctx"><span class="ln">\${nA++}</span>\${esc(d.v)}</div><div class="diff-cell ctx"><span class="ln">\${nB++}</span>\${esc(d.v)}</div>\`;
    } else if (d.t === '-') {
      cells += \`<div class="diff-cell del"><span class="ln">\${nA++}</span>\${esc(d.v)}</div><div class="diff-cell empty"></div>\`;
    } else {
      cells += \`<div class="diff-cell empty"></div><div class="diff-cell add"><span class="ln">\${nB++}</span>\${esc(d.v)}</div>\`;
    }
  }
  return \`<div class="diff-wrap"><div class="diff-col-hdrs"><div class="diff-col-hdr a">\${labelA}</div><div class="diff-col-hdr b">\${labelB}</div></div><div class="diff-scroll"><div class="diff-grid">\${cells}</div></div></div>\`;
}

function lcs(A, B) {
  // Trim the common prefix/suffix first \u2014 layer JSONs and function bodies are
  // mostly identical, so the O(n\xB7m) alignment only needs to run on the changed
  // middle. The old version bailed out entirely past 800 lines and rendered
  // "all of A deleted, then all of B added" \u2014 the misaligned stacked view.
  let pre = 0;
  while (pre < A.length && pre < B.length && A[pre] === B[pre]) pre++;
  let suf = 0;
  while (suf < A.length - pre && suf < B.length - pre && A[A.length-1-suf] === B[B.length-1-suf]) suf++;
  const midA = A.slice(pre, A.length - suf), midB = B.slice(pre, B.length - suf);
  const n = midA.length, m = midB.length;
  let aligned;
  if (n === 0 && m === 0) {
    aligned = [];
  } else if (n > 2500 || m > 2500) {
    // Genuinely massive changed region \u2014 alignment too expensive; the
    // native Diff button handles these properly.
    aligned = [...midA.map(v=>({t:'-',v})), ...midB.map(v=>({t:'+',v}))];
  } else {
    const dp = Array.from({length:n+1},()=>new Int32Array(m+1));
    for (let i=n-1;i>=0;i--) for (let j=m-1;j>=0;j--) dp[i][j]=midA[i]===midB[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
    aligned=[]; let i=0,j=0;
    while(i<n||j<m){
      if(i<n&&j<m&&midA[i]===midB[j]){aligned.push({t:'=',v:midA[i]});i++;j++;}
      else if(j<m&&(i>=n||dp[i][j+1]>=dp[i+1][j])){aligned.push({t:'+',v:midB[j]});j++;}
      else{aligned.push({t:'-',v:midA[i]});i++;}
    }
  }
  const out=[...A.slice(0,pre).map(v=>({t:'=',v})), ...aligned, ...A.slice(A.length-suf).map(v=>({t:'=',v}))];
  const CTX=3, result=[];
  let equalRun=[];
  // Collapse long equal runs into a skip row, keeping CTX context lines on the
  // sides that touch a change. Every line is accounted for exactly once \u2014 the
  // old version double-pushed short trailing runs and dropped end-of-file runs
  // without a skip marker, which corrupted the line numbers.
  function flush(last){
    if(!equalRun.length) return;
    if(result.length===0&&last){result.push(...equalRun);equalRun=[];return;}
    const head = result.length>0 ? CTX : 0; // context after a change
    const tail = last ? 0 : CTX;            // context before the next change
    if (equalRun.length <= head + tail) {
      result.push(...equalRun);
    } else {
      if (head) result.push(...equalRun.slice(0, head));
      const midCount = equalRun.length - head - tail;
      result.push({t:'skip',v:'\u2026 '+midCount+' unchanged lines \u2026',countA:midCount,countB:midCount});
      if (tail) result.push(...equalRun.slice(-tail));
    }
    equalRun=[];
  }
  for(const d of out){ if(d.t==='=') equalRun.push(d); else{flush(false);result.push(d);} }
  flush(true);
  return result;
}

function inlineListDiff(strA, strB, labelA, labelB) {
  const setA = new Set((strA||'').split('\\n').filter(Boolean));
  const setB = new Set((strB||'').split('\\n').filter(Boolean));
  const all = [...new Set([...setA,...setB])].sort();
  let cells = '';
  for (const item of all) {
    const inA=setA.has(item), inB=setB.has(item);
    if(inA&&inB){ cells+=\`<div class="diff-cell ctx">\${esc(item)}</div><div class="diff-cell ctx">\${esc(item)}</div>\`; }
    else if(inA){ cells+=\`<div class="diff-cell del">\${esc(item)}</div><div class="diff-cell empty"></div>\`; }
    else       { cells+=\`<div class="diff-cell empty"></div><div class="diff-cell add">\${esc(item)}</div>\`; }
  }
  return \`<div class="diff-wrap"><div class="diff-col-hdrs"><div class="diff-col-hdr a">\${labelA}</div><div class="diff-col-hdr b">\${labelB}</div></div><div class="diff-scroll"><div class="diff-grid">\${cells}</div></div></div>\`;
}

// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
// UI HELPERS
// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550

function chip(filter, cls, label, group, count) {
  const cur = group==='fnFilter'?FN_FILTER : group==='bpmFilter'?BPM_FILTER : LY_FILTER;
  const badge = count!==undefined ? \`<span class="chip-count">\${count}</span>\` : '';
  return \`<button class="chip \${cls} \${filter===cur?'active':''}" data-chip="\${group}" onclick="\${group}('\${filter}',this)">\${label}\${badge}</button>\`;
}
function toggleFn(id) { document.getElementById(id)?.classList.toggle('open'); }
function toggleEl(id, chevId) {
  const el = document.getElementById(id), chev = document.getElementById(chevId);
  const open = el.style.display === 'none';
  el.style.display = open ? 'block' : 'none';
  if (chev) chev.classList.toggle('open', open);
}
function switchFnTab(btn, fnID, tab) {
  const body = btn.closest('.fn-body') || btn.closest('.lib-info-body');
  if (!body) return;
  body.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
  body.querySelectorAll('.pane').forEach(p=>p.classList.remove('active'));
  btn.classList.add('active');
  body.querySelector(\`.pane[data-fn="\${fnID}"][data-tab="\${tab}"]\`)?.classList.add('active');
}
function switchLibTab(btn, lid, tab) {
  const wrap = btn.closest('div[id="' + lid + '"]') || btn.parentElement?.nextElementSibling?.parentElement;
  if (!wrap) return;
  btn.closest('.tabs')?.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll(\`[data-libtab="\${lid}"]\`).forEach(p=>p.classList.remove('active'));
  document.querySelector(\`[data-libtab="\${lid}"][data-tab="\${tab}"]\`)?.classList.add('active');
}
</script>
<script>
${Tg}
</script>
</body>
</html>`}};_r.KEY="efxCompare";_r.panels=new Map;Ro.ComparePanel=_r;Ro.compareFunctionsData=Xl;Ro.compareBpmData=Ql});var ls=se((Ew,rd)=>{"use strict";var Me=require("vscode"),{bodyCodeText:Pg}=Et(),Xn=null,Zl=300,ed=200;function Rg(){Xn=null}function as(t){return`${t.config.serverUrl}|${t.config.company}`}function Ug(t){return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}async function qg(t){let e=await t.getLibraryList(),n=[...new Set(e.map(s=>s.LibraryID))].sort();if(!n.length)return{key:as(t),loadedAt:Date.now(),fns:[],libCount:0};let r=await t.request(t.getDesignerUrl("GetLibraries"),{libraryIds:n});if(!r||typeof r!="object")throw new Error(`Unexpected GetLibraries response \u2014 expected JSON, got ${typeof r}.`);let o=r.returnObj||r,i=[];for(let s of o.EfxFunction||[]){let a=Pg(s.Body);a&&i.push({libraryId:s.LibraryID,functionId:s.FunctionID,description:s.Description||"",lines:String(a||"").replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`)})}return i.sort((s,a)=>s.libraryId.localeCompare(a.libraryId)||s.functionId.localeCompare(a.functionId)),{key:as(t),loadedAt:Date.now(),fns:i,libCount:n.length}}async function cs(t,e){let n=as(t);return!e&&Xn&&Xn.key===n||(Xn=await Me.window.withProgress({location:Me.ProgressLocation.Notification,title:"EFx: Indexing function library\u2026"},()=>qg(t))),Xn}function jg(t,e){let n=e.regex?t:Ug(t);return e.word&&(n=`\\b${n}\\b`),new RegExp(n,e.caseSensitive?"g":"gi")}function td(t,e){t.lastIndex=0;let n=t.exec(e);return n&&n[0].length>0?n:null}function Wg(t,e,n){let r=t.length-t.replace(/^\s+/,"").length,o=t.slice(r),i=e-r;if(o.length>ed){let s=Math.max(0,i-30);o=(s>0?"\u2026":"")+o.slice(s,s+ed),i=i-s+(s>0?1:0)}return{text:o,start:i,end:i+n}}function nd(t,e,n,r){let o=jg(e,n),i=[],s=0;for(let a of t.fns)if(!(r&&a.libraryId!==r)){td(o,a.functionId)&&(s++,i.length<Zl&&i.push({fn:a,line:0,col:0,len:0,kind:"name"}));for(let c=0;c<a.lines.length;c++){let l=td(o,a.lines[c]);l&&(s++,i.length<Zl&&i.push({fn:a,line:c+1,col:l.index,len:l[0].length,kind:"code"}))}}return{hits:i,total:s}}function Hg(t,e){let n=t.hits.map(r=>r.kind==="name"?{label:`$(symbol-function) ${r.fn.functionId}`,description:`${r.fn.libraryId} \u2014 function name`,detail:r.fn.description||void 0,alwaysShow:!0,hit:r}:{label:Wg(r.fn.lines[r.line-1],r.col,r.len).text||"(blank line)",description:`${r.fn.libraryId}.${r.fn.functionId}:${r.line}`,alwaysShow:!0,hit:r});return t.total>t.hits.length&&n.push({label:`$(ellipsis) ${t.total-t.hits.length} more matches not shown`,description:`narrow the search \u2014 showing the first ${t.hits.length} of ${t.total}`,alwaysShow:!0}),n.length||n.push({label:"$(search-stop) No matches",description:`searched ${e.fns.length} functions`,alwaysShow:!0}),n}function Vg(t){let e=Math.min(t.lineCount,12);for(let n=0;n<e;n++){let r=t.lineAt(n).text;if(/^\/\/\s*(-{10,}|─{10,})/.test(r))return n+2;if(!r.startsWith("//")&&r.trim()!=="")break}return 0}function zg(t,e){if(e.kind!=="code")return 0;let n=e.fn.lines[e.line-1],r=Vg(t)+e.line-1;if(r<t.lineCount&&t.lineAt(r).text===n)return r;for(let o=0;o<t.lineCount;o++)if(t.lineAt(o).text===n)return o;return Math.min(Math.max(r,0),Math.max(t.lineCount-1,0))}async function Kg(t){let{libraryId:e,functionId:n}=t.fn;await Me.commands.executeCommand("efx.pullFunction",{libraryId:e,func:{FunctionID:n},signatures:[]});let r=Me.window.activeTextEditor;if(!r||!r.document.fileName.endsWith(`${n}.cs`))return;let o=zg(r.document,t),i=r.document.lineAt(o).text.length,s=t.kind==="code"?Math.min(t.col,i):0,a=t.kind==="code"?Math.min(t.col+t.len,i):0,c=new Me.Range(o,s,o,a);r.selection=new Me.Selection(c.start,c.end),r.revealRange(c,Me.TextEditorRevealType.InCenter)}var Gt={case:{iconPath:new Me.ThemeIcon("case-sensitive"),tooltip:"Toggle Match Case"},word:{iconPath:new Me.ThemeIcon("whole-word"),tooltip:"Toggle Match Whole Word"},regex:{iconPath:new Me.ThemeIcon("regex"),tooltip:"Toggle Use Regular Expression"},reload:{iconPath:new Me.ThemeIcon("refresh"),tooltip:"Re-index the function library"}};function Gg(t){let e=Math.round((Date.now()-t)/1e3);if(e<60)return"just now";let n=Math.round(e/60);return n<60?`${n}m ago`:`${Math.round(n/60)}h ago`}async function Yg(t,e={}){if(!t){Me.window.showWarningMessage("EFx: Configure connection first (gear icon)");return}let n;try{n=await cs(t,!1)}catch(y){Me.window.showErrorMessage(`EFx Find: could not index the library: ${y.message}`);return}let r=e.libraryId||null,o={caseSensitive:!1,word:!1,regex:!1},i=Me.window.createQuickPick();i.buttons=[Gt.case,Gt.word,Gt.regex,Gt.reload],i.matchOnDescription=!1,i.matchOnDetail=!1,i.ignoreFocusOut=!1;let s=y=>o[y]?"on":"off",a=y=>{let A=r?`in ${r}`:"in all libraries";i.title=`Find in Functions \u2014 ${A}  \xB7  Aa ${s("case")}  \xB7  ab ${s("word")}  \xB7  .* ${s("regex")}${y?`  \xB7  ${y}`:""}`},c=()=>{let y=r?n.fns.filter(A=>A.libraryId===r).length:n.fns.length;i.placeholder=`Search ${y} function${y===1?"":"s"} \xB7 ${t.config.company} \xB7 indexed ${Gg(n.loadedAt)}`},l=()=>{let y=i.value;if(!y){i.items=[],a();return}try{let A=nd(n,y,o,r);i.items=Hg(A,n),a(`${A.total} match${A.total===1?"":"es"}`)}catch(A){i.items=[{label:"$(error) Invalid regular expression",description:A.message,alwaysShow:!0}],a()}};i.onDidChangeValue(l),i.onDidTriggerButton(async y=>{if(y===Gt.reload){i.busy=!0;try{n=await cs(t,!0)}catch(A){Me.window.showErrorMessage(`EFx Find: re-index failed: ${A.message}`)}i.busy=!1,c()}else y===Gt.case?o.caseSensitive=!o.caseSensitive:y===Gt.word?o.word=!o.word:y===Gt.regex&&(o.regex=!o.regex);l()}),i.onDidAccept(async()=>{let y=i.selectedItems[0];if(!(!y||!y.hit)){i.hide();try{await Kg(y.hit)}catch(A){Me.window.showErrorMessage(`EFx Find: could not open ${y.hit.fn.functionId}: ${A.message}`)}}}),i.onDidHide(()=>i.dispose());let u=Me.window.activeTextEditor?.selection,p=u&&!u.isEmpty&&u.isSingleLine?Me.window.activeTextEditor.document.getText(u).trim():"";p&&(i.value=p),c(),l(),i.show()}rd.exports={openFunctionSearch:Yg,clearSearchCache:Rg,getCorpus:cs,search:nd}});var jo=se((xw,id)=>{"use strict";var qo=[{key:"read",title:"Read and pull"},{key:"push",title:"Push code"},{key:"execute",title:"Execute functions"},{key:"promote",title:"Promote / demote"},{key:"create",title:"Create functions, libraries and BPMs"},{key:"delete",title:"Delete functions and libraries"},{key:"layers",title:"Save layer drafts"},{key:"publish",title:"Publish layers"},{key:"overwrite",title:"Overwrite newer Epicor changes"},{key:"baq",title:"Run BAQs"},{key:"profiles",title:"Edit profiles"}],Uo=["allow","ask","disallow"],Jg=new Map(qo.map(t=>[t.key,t.title]));function ds(t){let e={};for(let{key:n}of qo){let r=t&&t[n];e[n]=Uo.includes(r)?r:"disallow"}return e}function od(t){let e=ds({});if(["read","write","risky"].includes(t)&&(e.read="allow",e.baq="allow"),["write","risky"].includes(t)){for(let n of["push","execute","create","delete","layers","profiles"])e[n]="allow";e.overwrite="ask",t==="risky"&&(e.promote="ask")}return e}function Xg(t){return t&&t.permissions&&typeof t.permissions=="object"?ds(t.permissions):od(t&&t.claudeAccess)}function Qg(t){let e=n=>t[n]!=="disallow";return e("promote")?"risky":qo.some(n=>!["read","baq","promote"].includes(n.key)&&e(n.key))?"write":e("read")||e("baq")?"read":"off"}var Zg=t=>t.reduce((e,n)=>Uo.indexOf(n)>Uo.indexOf(e)?n:e,"allow");id.exports={ACTIONS:qo,VALUES:Uo,TITLE:Jg,clean:ds,fromLevel:od,permissionsOf:Xg,legacyLevel:Qg,strictest:Zg}});var hs=se((Dw,ud)=>{"use strict";var Dt=require("vscode"),lt=require("fs"),Ot=require("path"),ey=require("os"),ad=/^[A-Za-z0-9-]{8,64}$/,us=/^([A-Za-z0-9-]{8,64})\.json$/,ty=300*1e3,ny=600*1e3,ry=20*1e3,oy=35*1e3,cd=Ot.join(ey.homedir(),".efx-manager"),ld=Ot.join(cd,"bridge.json"),dd="_claude",iy="cpi.epicor-efx-manager",sy=cr(),ay=es(),{TITLE:sd,permissionsOf:ps,legacyLevel:cy,strictest:ly}=jo();function fs(t,e){let n=`${t}.${process.pid}.tmp`;lt.writeFileSync(n,JSON.stringify(e,null,2),"utf-8"),lt.renameSync(n,t)}function dy(t,e,n){let r;return Promise.race([t.finally(()=>clearTimeout(r)),new Promise((o,i)=>{r=setTimeout(()=>i(new Error(n)),e)})])}var ms=class{constructor(e,n,r){this.context=e,this.api=n,this.ops=r,this.queue=Promise.resolve(),this.inFlight=new Set,this.watcher=null,this.watchedDir=null,this.sweepTimer=null,this.held=new Map}start(){let e=this.context;e.subscriptions.push(Dt.window.registerUriHandler({handleUri:n=>this.handleUri(n)})),e.subscriptions.push(Dt.workspace.onDidChangeConfiguration(n=>{n.affectsConfiguration("efx")&&this.refresh()})),e.subscriptions.push({dispose:()=>this.stopWatching()}),this.refresh()}refresh(){try{this.writeBridgeFile()}catch(e){console.error("EFx Claude bridge: bridge.json write failed",e)}this.watchActiveDir()}requestDir(e){let n=this.api.profileRootNoPrompt(e);return n?Ot.join(n,dd):null}writeBridgeFile(){let e=this.api.getActiveProfileName(),n=this.api.getProfiles().map(r=>({name:r.name,serverUrl:r.serverUrl||"",companies:r.companies||[],allCompaniesId:r.allCompaniesId,permissions:ps(r),claudeAccess:cy(ps(r)),authType:r.authType==="entra"?"entra":"basic",root:this.api.profileRootNoPrompt(r.name)}));lt.mkdirSync(cd,{recursive:!0}),fs(ld,{version:1,pid:process.pid,appName:Dt.env.appName,uriScheme:Dt.env.uriScheme,extensionId:this.context.extension&&this.context.extension.id||iy,activeProfile:e||null,activeCompany:this.api.getActiveCompany()||null,requestDir:e?this.requestDir(e):null,storageLocationSet:!!this.api.profileRootNoPrompt(e||"Default"),profiles:n,updatedAt:new Date().toISOString()})}stopWatching(){if(this.watcher)try{this.watcher.close()}catch{}this.sweepTimer&&clearInterval(this.sweepTimer),this.watcher=null,this.sweepTimer=null,this.watchedDir=null}watchActiveDir(){let e=this.api.getActiveProfileName(),n=e?this.requestDir(e):null;if(n!==this.watchedDir&&(this.stopWatching(),!!n)){try{lt.mkdirSync(n,{recursive:!0})}catch{return}this.watchedDir=n,this.holdLeftovers(n);try{this.watcher=lt.watch(n,(r,o)=>{let i=o&&String(o).match(us);i&&this.enqueue(i[1])}),this.watcher.on("error",()=>{})}catch{}this.sweepTimer=setInterval(()=>this.sweep(),2e3),this.sweep()}}sweep(){let e=this.watchedDir;if(!e)return;let n=[];try{n=lt.readdirSync(e)}catch{return}for(let r of n){let o=r.match(us);o&&this.enqueue(o[1])}}holdLeftovers(e){let n=[];try{n=lt.readdirSync(e)}catch{return}let r=n.map(o=>(o.match(us)||[])[1]).filter(Boolean);if(r.length){for(let o of r)this.held.set(o,e);setTimeout(()=>this.discardHeld(e),oy)}}discardHeld(e){let n=0;for(let[r,o]of this.held){if(o!==e)continue;this.held.delete(r);let i=Ot.join(e,`${r}.json`),s=Ot.join(e,`${r}.discarded-${process.pid}`);try{lt.renameSync(i,s)}catch{continue}try{lt.unlinkSync(s),n++}catch{}}n&&(console.log(`EFx Claude bridge: discarded ${n} leftover request(s) in ${e}`),Dt.window.setStatusBarMessage(`EFx: discarded ${n} stale Claude request${n===1?"":"s"} from before VS Code started`,8e3))}handleUri(e){if(e.path==="/auth")return sy.handleRedirect(e);if(e.path!=="/request")return;let n=new URLSearchParams(e.query).get("id")||"";if(!ad.test(n)){Dt.window.showWarningMessage("EFx: Ignored a Claude request link with an invalid id.");return}this.watchActiveDir(),this.held.delete(n),this.enqueue(n)}enqueue(e){this.inFlight.has(e)||this.held.has(e)||(this.inFlight.add(e),this.queue=this.queue.then(()=>this.process(e)).catch(n=>console.error("EFx Claude bridge:",n)).finally(()=>this.inFlight.delete(e)))}async process(e){let n=this.watchedDir;if(!n)return;let r=Ot.join(n,`${e}.json`),o=Ot.join(n,`${e}.claimed-${process.pid}`);try{lt.renameSync(r,o)}catch{return}let i=null,s=null;try{i=JSON.parse(lt.readFileSync(o,"utf-8"))}catch(u){s=u.message}try{lt.unlinkSync(o)}catch{}try{fs(Ot.join(n,`${e}.ack.json`),{id:e,pid:process.pid,at:new Date().toISOString()})}catch{}let a;try{a=s?{ok:!1,error:`Request file is not valid JSON: ${s}`}:await this.run(e,i)}catch(u){a={ok:!1,error:u.message||String(u)}}let c=null;try{c=ay.mcpOutdated(this.context,i&&i.mcpVersion)}catch{}let l={id:e,profile:i&&i.profile,op:i&&i.op,finishedAt:new Date().toISOString(),...a,...c?{mcpUpdate:c}:{}};try{fs(Ot.join(n,`${e}.result.json`),l)}catch(u){console.error("EFx Claude bridge: result write failed",u)}this.notify(l)}async run(e,n){if(!n||typeof n!="object")return{ok:!1,error:"Empty request"};if(n.id!==e)return{ok:!1,error:"Request id does not match its file name"};let r=Date.now()-Date.parse(n.createdAt||"");if(!(r>=-6e4&&r<=ny))return{ok:!1,error:"Request is missing createdAt or is older than 10 minutes"};let o=this.ops[n.op];if(!o)return{ok:!1,error:`Unknown op "${n.op}"`};try{await dy(this.api.clientReady(),ry,"timeout")}catch{}let i=this.api.getActiveProfileName();if(!i)return{ok:!1,error:"No active EFx profile in VS Code"};if(n.profile!==i)return{ok:!1,error:`Request is for profile "${n.profile}" but the active profile is "${i}". Claude never switches profiles implicitly \u2014 use switch_profile.`};let s=this.api.getActiveProfile();if(o.needsClient!==!1&&!this.api.getClient())return{ok:!1,error:`Profile "${i}" is not connected (no stored password?). Open EFx: Manage Profiles in VS Code.`};let a=n.args&&typeof n.args=="object"?n.args:{},c=await this.check(n.op,o,a,s);if(c.error)return{ok:!1,error:c.error};let l=await o.run(a,{profile:s,id:e,allowDemote:c.allowDemote});return{ok:l&&typeof l.ok=="boolean"?l.ok:!0,result:l}}async check(e,n,r,o){let i=[],s=!!n.preview&&r.preview===!0,a=n.on&&n.on(r)||o.name;i.push({profile:a,action:s?"read":n.action});for(let p of n.needs?n.needs(r):[])s&&!(p.action==="read"&&p.profile)||i.push({profile:p.profile||a,action:p.action});let c=[];if(n.libraries&&!s){let p=new Set(n.libraries(r).filter(Boolean).map(y=>y.toLowerCase()));p.size&&(c=(await this.api.getClient().getLibraryList()).filter(y=>y.Published&&p.has(String(y.LibraryID).toLowerCase())).map(y=>y.LibraryID)),c.length&&i.push({profile:a,action:"promote"})}let l=this.api.getProfiles(),u=[];for(let p of i){let y=l.find(C=>C.name===p.profile);if(!y)return{error:`Profile "${p.profile}" not found`};let A=ps(y)[p.action];if(A==="disallow")return{error:`${sd.get(p.action)} is turned off for ${p.profile} in VS Code (EFx: Manage Profiles).${c.length&&p.action==="promote"?` ${c.join(", ")} is promoted, and changing it means demoting it.`:""} Nothing was changed.`};u.push(A)}if(ly(u)==="ask"&&!n.quiet){let y=[...[...new Set(i.filter((B,P)=>u[P]==="ask").map(B=>`${sd.get(B.action)} on ${B.profile}`))],...c.length?[`${c.join(", ")} is promoted: demoted for this, then promoted again.`]:[],"",uy(r)].join(`
`),A=Date.now();if(await Dt.window.showWarningMessage(`Claude: ${e} on ${o.name}?`,{modal:!0,detail:y},"Allow")!=="Allow")return{error:"The user said no in VS Code. Nothing was changed."};if(Date.now()-A>ty)return{error:"The answer came after the request timed out. Nothing was changed, so ask again."}}return{allowDemote:c.length>0}}notify(e){let n=this.ops[e.op],r=e.result&&e.result.summary,o=`Claude: ${e.op||"request"} on ${e.profile||"?"} \u2014 ${e.ok?r||"done":r||e.error||"failed"}`;n&&n.action!=="read"?(e.ok?Dt.window.showInformationMessage:Dt.window.showWarningMessage)(o):Dt.window.setStatusBarMessage(o,6e3)}};function uy(t){return Object.entries(t).map(([e,n])=>{let r=typeof n=="string"?n:JSON.stringify(n);return`${e}: ${r.length>400?`${r.slice(0,400)}\u2026 (${r.length} characters)`:r}`}).join(`
`).slice(0,2500)}ud.exports={ClaudeBridge:ms,BRIDGE_FILE:ld,REQUEST_DIR:dd,ID_RE:ad}});var yd=se((Cw,gd)=>{"use strict";var Qn=require("vscode"),py=require("path"),fy=require("crypto"),{BRIDGE_FILE:my,REQUEST_DIR:hy}=hs(),{ACTIONS:pd,permissionsOf:gy,clean:hd}=jo(),yy=/^[A-Za-z0-9_\-. ]+$/,fd=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,by=/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/,wy=["clientId","tenantId","scope","redirectUri"],gs=["password","apiKey"],Zn=null,ys=class t{static open(e,n,r){if(Zn){Zn.load(r||null),Zn.panel.reveal();return}Zn=new t(e,n),Zn.load(r||null)}constructor(e,n){this.context=e,this.deps=n,this.originalName=null,this.pending={},this.ready=!1,this.panel=Qn.window.createWebviewPanel("efxProfile","EFx Profile",Qn.ViewColumn.Active,{enableScripts:!0,retainContextWhenHidden:!0}),this.panel.webview.html=Ey(fy.randomBytes(16).toString("base64"),this.panel.webview.cspSource),this.panel.onDidDispose(()=>{Zn=null,this.pending={}}),this.panel.webview.onDidReceiveMessage(r=>{this.onMessage(r).catch(o=>this.post({type:"error",message:o.message||String(o),field:o.field}))})}post(e){this.panel.webview.postMessage(e)}load(e){this.originalName=e,this.pending={},this.panel.title=e?`EFx Profile: ${e}`:"New EFx Profile",this.ready&&this.sendState().catch(n=>this.post({type:"error",message:n.message}))}secretKey(e,n){return this.deps.profileSecretKey(e,n)}async storedSecret(e){return this.originalName&&await this.context.secrets.get(this.secretKey(this.originalName,e))||""}async effectiveSecret(e){return e in this.pending?this.pending[e]||"":this.storedSecret(e)}async sendState(){let e=this.deps,n=this.originalName,r=n?e.getProfiles().find(c=>c.name===n):null;if(n&&!r)throw new Error(`Profile "${n}" no longer exists.`);let o=r?JSON.parse(JSON.stringify(r)):{name:"",serverUrl:"",username:"",companies:[],autoPush:!1,autoClean:!1};o.authType=e.authTypeOf(o),o.permissions=gy(o);let i={};for(let c of gs)i[c]=!!await this.storedSecret(c);let s=r?e.profileRootNoPrompt(r.name):null,a=e.getActiveProfileName();this.post({type:"state",profiles:e.getProfiles().map(c=>({name:c.name,active:c.name===a})),isNew:!r,isActive:!!r&&e.getActiveProfileName()===r.name,activeCompany:e.getActiveCompany(),draft:o,secrets:i,pending:this.pendingView(),actions:pd,authState:r?await e.auth.getAuthState(r):{state:"n/a"},bridge:{file:my,requestDir:s?py.join(s,hy):null}})}pendingView(){let e={};for(let n of Object.keys(this.pending))e[n]=this.pending[n]===null?"clear":"set";return e}async onMessage(e){if(!(!e||typeof e!="object"))switch(e.type){case"ready":return this.ready=!0,this.sendState();case"setSecret":{if(!gs.includes(e.kind))return;let n=typeof e.value=="string"?e.value:"";if(!n)throw Object.assign(new Error("Nothing typed."),{field:e.kind});return this.pending[e.kind]=n,this.post({type:"pending",pending:this.pendingView()})}case"clearSecret":return e.kind!=="apiKey"?void 0:(this.pending.apiKey=null,this.post({type:"pending",pending:this.pendingView()}));case"undoSecret":return delete this.pending[e.kind],this.post({type:"pending",pending:this.pendingView()});case"fetchCompanies":return this.fetchCompanies(e.draft||{},String(e.seed||"").trim());case"save":return this.save(e.draft||{},e.activeCompany?String(e.activeCompany):"");case"switch":return(e.dirty||Object.keys(this.pending).length)&&await Qn.window.showWarningMessage(`Discard unsaved changes to "${this.originalName||"new profile"}"?`,{modal:!0},"Discard")!=="Discard"?this.post({type:"switchCancelled"}):this.load(typeof e.name=="string"&&e.name?e.name:null);case"signIn":{let n=this.originalName&&this.deps.getProfiles().find(r=>r.name===this.originalName);if(!n)throw new Error("Save the profile first.");return await Qn.commands.executeCommand("efx.signIn",n.name),this.post({type:"authState",authState:await this.deps.auth.getAuthState(n)})}case"applyAccessAll":return this.applyAccessAll(e.permissions);case"revert":return this.pending={},this.sendState();case"close":return this.panel.dispose()}}async applyAccessAll(e){let n=this.deps,r=hd(e),o=n.getProfiles();if(!o.length)throw new Error("No saved profiles yet.");if(await Qn.window.showWarningMessage(`Use these permissions on all ${o.length} profiles?`,{modal:!0,detail:`${pd.map(s=>`${s.title}: ${r[s.key]}`).join(`
`)}

${o.map(s=>s.name).join(", ")}`},"Apply to all")==="Apply to all"){for(let s of o)s.permissions={...r},delete s.claudeAccess;await n.setProfiles(o),this.post({type:"accessApplied",count:o.length})}}async fetchCompanies(e,n){let r=md(e,{});if(!r.serverUrl||!r.username)throw new Error("Server URL and username first.");if(!n)throw Object.assign(new Error("Enter a company to authenticate the lookup against."),{field:"seed"});let o;if(r.authType==="entra"){let s=this.originalName&&this.deps.getProfiles().find(a=>a.name===this.originalName);if(!s||this.deps.authTypeOf(s)!=="entra")throw new Error("Save the Entra profile and sign in first, then fetch.");o=new this.deps.EpicorClient(this.deps.auth.clientConfig(s,n))}else{let s=await this.effectiveSecret("password");if(!s)throw Object.assign(new Error("Set a password first (Authentication tab)."),{field:"password"});let a=await this.effectiveSecret("apiKey");o=new this.deps.EpicorClient(this.deps.auth.draftBasicConfig({serverUrl:r.serverUrl,company:n,username:r.username,password:s,apiKey:a}))}this.post({type:"busy",text:`Fetching companies for ${r.username}\u2026`});let i=await o.getUserCompanies();this.post({type:"companies",companies:Array.from(new Set([n,...i]))})}async save(e,n){let r=this.deps,o=this.context.secrets,i=this.originalName,s=r.getProfiles(),a=i?s.findIndex(p=>p.name===i):-1;if(i&&a<0)throw new Error(`Profile "${i}" was deleted elsewhere \u2014 close this panel.`);let c=md(e,a>=0?s[a]:{}),l=vy(c);if(l)throw Object.assign(new Error(l.message),{field:l.field});if(s.some((p,y)=>y!==a&&p.name===c.name))throw Object.assign(new Error(`Profile "${c.name}" already exists.`),{field:"name"});if(c.authType==="basic"&&!await this.effectiveSecret("password"))throw Object.assign(new Error("Basic auth needs a password."),{field:"password"});if(i&&c.name!==i)for(let p of gs){let y=await o.get(this.secretKey(i,p));y&&await o.store(this.secretKey(c.name,p),y),await o.delete(this.secretKey(i,p))}for(let[p,y]of Object.entries(this.pending))y===null?await o.delete(this.secretKey(c.name,p)):await o.store(this.secretKey(c.name,p),y);c.authType==="entra"&&await o.delete(this.secretKey(c.name,"password")),a>=0?s[a]=c:s.push(c),await r.setProfiles(s),this.pending={},this.originalName=c.name,this.panel.title=`EFx Profile: ${c.name}`,!!i&&r.getActiveProfileName()===i?(c.name!==i&&await r.setActiveProfileName(c.name),n&&c.companies.includes(n)&&await r.setActiveCompany(n),await r.activateProfile(c.name)):!i&&s.length===1?await r.activateProfile(c.name):i||Qn.window.showInformationMessage(`EFx: Profile "${c.name}" saved.`,"Activate").then(p=>{p==="Activate"&&r.activateProfile(c.name)}),await this.sendState(),this.post({type:"saved"})}};function md(t,e){let n=o=>typeof o=="string"?o.trim():"",r={...e};r.name=n(t.name),r.serverUrl=n(t.serverUrl).replace(/\/+$/,""),r.username=n(t.username),r.companies=Array.isArray(t.companies)?Array.from(new Set(t.companies.map(o=>String(o).trim()).filter(Boolean))):[],r.allCompaniesId=n(t.allCompaniesId),r.allCompaniesId||delete r.allCompaniesId,r.autoPush=!!t.autoPush,r.autoClean=!!t.autoClean,r.permissions=hd(t.permissions),delete r.claudeAccess,r.authType=t.authType==="entra"?"entra":"basic";for(let o of wy)r.authType==="entra"?r[o]=n(t[o]):delete r[o];return r}function vy(t){if(!t.name)return{field:"name",message:"Name is required."};if(!yy.test(t.name))return{field:"name",message:"Name: letters, numbers, space, dash, dot, underscore."};if(!/^https?:\/\/\S+$/.test(t.serverUrl))return{field:"serverUrl",message:"Server URL must start with http:// or https://."};if(!t.username)return{field:"username",message:t.authType==="entra"?"Epicor user ID is required.":"Username is required."};if(!t.companies.length)return{field:"companies",message:"At least one company."};if(/[\s,]/.test(t.allCompaniesId||""))return{field:"allCompaniesId",message:"All Companies tenant ID: one ID, no spaces or commas."};if(t.authType==="entra"){if(!fd.test(t.clientId))return{field:"clientId",message:"Client ID must be a GUID."};if(!fd.test(t.tenantId)&&!by.test(t.tenantId))return{field:"tenantId",message:"Tenant must be a GUID or a domain."};if(!t.scope||/\s/.test(t.scope))return{field:"scope",message:"One scope, no spaces."};if(t.redirectUri&&!/^https:\/\/\S+$/.test(t.redirectUri))return{field:"redirectUri",message:"Redirect must be an https address, or empty for the vscode:// link."}}return null}function Ey(t,e){return`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${e} 'nonce-${t}'; script-src 'nonce-${t}';">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style nonce="${t}">
body{font-family:var(--vscode-font-family);font-size:var(--vscode-font-size);color:var(--vscode-foreground);background:var(--vscode-editor-background);margin:0;padding:0}
.wrap{max-width:720px;padding:16px 24px 80px}
h1{font-size:16px;font-weight:600;margin:4px 0 12px}
.tag{font-size:11px;padding:1px 6px;border-radius:8px;margin-left:8px;background:var(--vscode-badge-background);color:var(--vscode-badge-foreground);vertical-align:middle}
.tabs{display:flex;border-bottom:1px solid var(--vscode-panel-border);margin-bottom:16px}
.tab{background:none;border:none;border-bottom:2px solid transparent;color:var(--vscode-descriptionForeground);padding:6px 14px;cursor:pointer;font:inherit}
.tab.on{color:var(--vscode-foreground);border-bottom-color:var(--vscode-focusBorder)}
.tab .dot{color:var(--vscode-errorForeground);margin-left:4px}
section{display:none}section.on{display:block}
.row{margin-bottom:14px}
label.l{display:block;font-weight:600;margin-bottom:4px}
.hint{color:var(--vscode-descriptionForeground);font-size:12px;margin-top:3px}
input[type=text],input[type=password],select{box-sizing:border-box;width:100%;padding:4px 6px;background:var(--vscode-input-background);color:var(--vscode-input-foreground);border:1px solid var(--vscode-input-border,transparent);font:inherit}
input:focus,select:focus{outline:1px solid var(--vscode-focusBorder)}
.bad{outline:1px solid var(--vscode-inputValidation-errorBorder,#f14c4c)!important}
.inline{display:flex;gap:6px;align-items:center}
.inline input{flex:1}
.mt{margin-top:6px}
.mb{margin-bottom:14px}
button.b{background:var(--vscode-button-secondaryBackground);color:var(--vscode-button-secondaryForeground);border:none;padding:4px 10px;cursor:pointer;font:inherit;white-space:nowrap}
button.b:hover{background:var(--vscode-button-secondaryHoverBackground)}
button.p{background:var(--vscode-button-background);color:var(--vscode-button-foreground)}
button.p:hover{background:var(--vscode-button-hoverBackground)}
button:disabled{opacity:.5;cursor:default}
.head{display:flex;align-items:center;gap:8px;margin:4px 0 12px}
.head select{width:auto;min-width:220px;font-size:13px}
/* Checkbox / radio drawn with VS Code's checkbox theme colors */
input[type=checkbox],input[type=radio]{-webkit-appearance:none;appearance:none;box-sizing:border-box;width:16px;height:16px;margin:1px 8px 0 0;flex-shrink:0;position:relative;cursor:pointer;
  border:1px solid var(--vscode-checkbox-border,var(--vscode-input-border,#6b6b6b));background:var(--vscode-checkbox-background,var(--vscode-input-background));border-radius:3px}
input[type=radio]{border-radius:50%}
input[type=checkbox]:checked::after{content:"";position:absolute;left:4px;top:1px;width:4px;height:8px;border:solid var(--vscode-checkbox-foreground,var(--vscode-foreground));border-width:0 2px 2px 0;transform:rotate(45deg)}
input[type=radio]:checked::after{content:"";position:absolute;inset:3px;border-radius:50%;background:var(--vscode-checkbox-foreground,var(--vscode-foreground))}
input[type=checkbox]:focus-visible,input[type=radio]:focus-visible{outline:1px solid var(--vscode-focusBorder);outline-offset:1px}
label.opt{display:flex;align-items:flex-start;padding:3px 0;cursor:pointer;line-height:18px}
.radio{display:flex;gap:22px;margin-top:2px}
.opt .d{color:var(--vscode-descriptionForeground)}
.access{margin:4px 0 10px}
.access{display:grid;grid-template-columns:minmax(200px,max-content) max-content;gap:5px 16px;align-items:center}
.access select{min-width:110px}
.box{border:1px solid var(--vscode-panel-border);padding:10px 12px;margin-bottom:14px}
.box h3{margin:0 0 8px;font-size:13px}
.status{font-size:12px;margin-left:6px}
.ok{color:var(--vscode-testing-iconPassed,#3fb950)}
.warn{color:var(--vscode-list-warningForeground,#cca700)}
.muted{color:var(--vscode-descriptionForeground)}
.cos{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:0 14px;margin:4px 0 8px}
code{font-family:var(--vscode-editor-font-family);font-size:12px;word-break:break-all}
.foot{position:fixed;left:0;right:0;bottom:0;display:flex;gap:8px;align-items:center;padding:10px 24px;background:var(--vscode-sideBar-background,var(--vscode-editor-background));border-top:1px solid var(--vscode-panel-border)}
.msg{flex:1;font-size:12px}
.msg.err{color:var(--vscode-errorForeground)}
</style></head><body>
<div class="wrap">
<div class="head"><select id="profileSel" aria-label="Profile"></select><span id="activeTag" class="tag" hidden>active</span></div>
<div class="tabs">
  <button class="tab on" data-tab="general">General<span class="dot" hidden>\u25CF</span></button>
  <button class="tab" data-tab="auth">Authentication<span class="dot" hidden>\u25CF</span></button>
  <button class="tab" data-tab="integrations">Integrations<span class="dot" hidden>\u25CF</span></button>
</div>

<section id="general" class="on">
  <div class="row"><label class="l" for="name">Name</label><input type="text" id="name" placeholder="Dev, Pilot, Prod\u2026"></div>
  <div class="row"><label class="l" for="serverUrl">Server URL</label><input type="text" id="serverUrl" placeholder="https://server/instance"></div>
  <div class="row">
    <label class="l">Companies</label>
    <div id="cos" class="cos"></div>
    <div class="inline"><input type="text" id="addCo" placeholder="Add company code"><button class="b" id="addCoBtn">Add</button></div>
    <div class="inline mt"><input type="text" id="seed" placeholder="Company to authenticate the lookup"><button class="b" id="fetchBtn">Fetch from server</button></div>
  </div>
  <div class="row" id="activeCoRow" hidden><label class="l" for="activeCo">Active company</label><select id="activeCo"></select></div>
  <div class="row"><label class="l" for="allCompaniesId">All Companies tenant ID</label><input type="text" id="allCompaniesId" placeholder="T_12345 (optional)">
    <div class="hint">The company Epicor stamps on all-company Kinetic layers. New PUBLISH layers get it; V layers keep a real company. Leave it empty to copy what the other layers use.</div></div>
  <div class="row">
    <label class="opt"><input type="checkbox" id="autoPush"><span>Auto-push to Epicor when a .cs file is saved</span></label>
    <label class="opt"><input type="checkbox" id="autoClean"><span>Delete the local .cs file when its tab is closed (only if fully saved)</span></label>
  </div>
</section>

<section id="auth">
  <div class="row">
    <label class="l">Sign-in method</label>
    <div class="radio">
      <label class="opt"><input type="radio" name="authType" value="basic"><span>Basic \u2014 username + password</span></label>
      <label class="opt"><input type="radio" name="authType" value="entra"><span>Entra SSO \u2014 Microsoft sign-in</span></label>
    </div>
    <div class="hint" id="entraSwitchHint" hidden>Saving as Entra deletes this profile's stored password.</div>
  </div>
  <div class="row"><label class="l" for="username" id="usernameLabel">Username</label><input type="text" id="username">
    <div class="hint" id="usernameHint" hidden>Still needed for company lookup and the layer preview. Sign-in itself goes through Entra.</div></div>

  <div class="box" id="basicBox">
    <h3>Password <span class="status" id="st-password"></span></h3>
    <div class="inline"><input type="password" id="in-password" placeholder="Type to set or change" autocomplete="off"><button class="b" data-set="password">Set</button><button class="b" data-undo="password" hidden>Undo</button></div>
  </div>

  <div class="box" id="entraBox">
    <h3>Entra app</h3>
    <div class="row"><label class="l" for="authUrl">Paste sign-in URL</label>
      <div class="inline"><input type="text" id="authUrl" placeholder="https://login.microsoftonline.com/\u2026/authorize?client_id=\u2026&amp;scope=\u2026"><button class="b" id="fillFromUrl">Fill</button></div></div>
    <div class="row"><label class="l" for="clientId">Client ID</label><input type="text" id="clientId" placeholder="Kinetic native app registration (GUID)"></div>
    <div class="row"><label class="l" for="tenantId">Tenant ID</label><input type="text" id="tenantId" placeholder="GUID or domain"></div>
    <div class="row"><label class="l" for="scope">Scope</label><input type="text" id="scope" placeholder="api://&lt;webAppId&gt;/&lt;scopeName&gt;"></div>
    <div class="row"><label class="l" for="redirectUri">Redirect URI</label><input type="text" id="redirectUri" placeholder="Empty = vscode:// link (needs admin)"></div>
    <div class="inline"><button class="b" id="signInBtn">Sign In</button><span class="status" id="signInStatus"></span></div>
  </div>

  <div class="box">
    <h3>API key <span class="status" id="st-apiKey"></span></h3>
    <div class="inline"><input type="password" id="in-apiKey" placeholder="Type to set or change" autocomplete="off"><button class="b" data-set="apiKey">Set</button><button class="b" id="clearKey">Clear</button><button class="b" data-undo="apiKey" hidden>Undo</button></div>
  </div>
</section>

<section id="integrations">
  <div class="box">
    <h3>Claude (EFx MCP server)</h3>
    <div class="hint mb">What each action does while this profile is active. Ask shows a question in VS Code every time.</div>
    <div class="access" id="accessList"></div>
    <div class="inline mb"><button class="b" data-all="allow">All Allow</button><button class="b" data-all="ask">All Ask</button><button class="b" data-all="disallow">All Disallow</button></div>
    <div class="inline mb"><button class="b" id="applyAllBtn">Apply to all profiles</button><span class="status muted" id="applyAllNote"></span></div>
    <div class="hint">Bridge file: <code id="bridgeFile"></code></div>
    <div class="hint">Request folder: <code id="reqDir"></code></div>
  </div>
</section>
</div>

<div class="foot">
  <button class="b p" id="saveBtn">Save</button>
  <button class="b" id="revertBtn">Revert</button>
  <button class="b" id="closeBtn">Close</button>
  <span class="msg" id="msg"></span>
</div>

<script nonce="${t}">
const vscode = acquireVsCodeApi();
const $ = id => document.getElementById(id);
const FIELD_TAB = { name:"general", serverUrl:"general", companies:"general", allCompaniesId:"general", seed:"general",
  username:"auth", authUrl:"auth", password:"auth", apiKey:"auth", clientId:"auth", tenantId:"auth", scope:"auth", redirectUri:"auth", permissions:"integrations" };
let S = null;            // last state from the extension
let known = [];          // companies shown as checkboxes
let checked = new Set();
let dirty = false;

function showTab(t){
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  document.querySelectorAll("section").forEach(s => s.classList.toggle("on", s.id === t));
}
document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => showTab(b.dataset.tab)));

function msg(text, err){ const m = $("msg"); m.textContent = text || ""; m.classList.toggle("err", !!err); }
function clearBad(){
  document.querySelectorAll(".bad").forEach(e => e.classList.remove("bad"));
  document.querySelectorAll(".tab .dot").forEach(d => d.hidden = true);
}
function markBad(field){
  if (!field) return;
  const el = $(field === "password" || field === "apiKey" ? "in-" + field
    : field === "companies" ? "addCo" : field === "permissions" ? "accessList" : field);
  if (el) el.classList.add("bad");
  const tab = FIELD_TAB[field];
  if (tab){ const b = document.querySelector('.tab[data-tab="' + tab + '"]'); b.querySelector(".dot").hidden = false; showTab(tab); }
}
function setDirty(v){ dirty = v; $("saveBtn").textContent = v ? "Save \u25CF" : "Save"; }

function authType(){ const r = document.querySelector('input[name=authType]:checked'); return r ? r.value : "basic"; }
function renderAuth(){
  const entra = authType() === "entra";
  $("basicBox").hidden = entra;
  $("entraBox").hidden = !entra;
  $("usernameLabel").textContent = entra ? "Epicor user ID" : "Username";
  $("usernameHint").hidden = !entra;
  $("entraSwitchHint").hidden = !(entra && S && S.secrets.password);
}
document.querySelectorAll('input[name=authType]').forEach(r => r.addEventListener("change", () => { renderAuth(); setDirty(true); }));

function secretStatus(kind){
  const p = S.pending[kind], el = $("st-" + kind);
  if (p === "set"){ el.textContent = "changes on save"; el.className = "status warn"; }
  else if (p === "clear"){ el.textContent = "cleared on save"; el.className = "status warn"; }
  else if (S.secrets[kind]){ el.textContent = "set"; el.className = "status ok"; }
  else { el.textContent = "not set"; el.className = "status muted"; }
  const undo = document.querySelector('[data-undo="' + kind + '"]');
  if (undo) undo.hidden = !p;
}

function renderCompanies(){
  const box = $("cos"); box.textContent = "";
  for (const c of known){
    const lab = document.createElement("label"); lab.className = "opt";
    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.checked = checked.has(c);
    cb.addEventListener("change", () => { cb.checked ? checked.add(c) : checked.delete(c); renderActiveCo(); setDirty(true); });
    const t = document.createElement("span"); t.textContent = c;
    lab.appendChild(cb); lab.appendChild(t);
    box.appendChild(lab);
  }
  if (!known.length){ const s = document.createElement("span"); s.className = "muted"; s.textContent = "None yet."; box.appendChild(s); }
  renderActiveCo();
}
function renderActiveCo(){
  $("activeCoRow").hidden = !(S && S.isActive);
  const sel = $("activeCo"), was = sel.value || (S && S.activeCompany);
  sel.textContent = "";
  for (const c of known.filter(c => checked.has(c))){
    const o = document.createElement("option"); o.value = c; o.textContent = c; sel.appendChild(o);
  }
  if ([...sel.options].some(o => o.value === was)) sel.value = was;
}
function addCompanies(list, check){
  for (const c of list){ if (!known.includes(c)) known.push(c); if (check) checked.add(c); }
  renderCompanies();
}
$("addCoBtn").addEventListener("click", () => {
  const v = $("addCo").value.trim().split(",").map(s => s.trim()).filter(Boolean);
  if (!v.length) return;
  addCompanies(v, true); $("addCo").value = ""; setDirty(true);
});
$("addCo").addEventListener("keydown", e => { if (e.key === "Enter") $("addCoBtn").click(); });

function collect(){
  return {
    name: $("name").value, serverUrl: $("serverUrl").value, username: $("username").value,
    companies: known.filter(c => checked.has(c)),
    allCompaniesId: $("allCompaniesId").value,
    autoPush: $("autoPush").checked, autoClean: $("autoClean").checked,
    permissions: permissions(), authType: authType(),
    clientId: $("clientId").value, tenantId: $("tenantId").value, scope: $("scope").value, redirectUri: $("redirectUri").value,
  };
}

$("fetchBtn").addEventListener("click", () => { clearBad(); vscode.postMessage({ type:"fetchCompanies", draft: collect(), seed: $("seed").value }); });
document.querySelectorAll("[data-set]").forEach(b => b.addEventListener("click", () => {
  const kind = b.dataset.set, input = $("in-" + kind);
  clearBad();
  vscode.postMessage({ type:"setSecret", kind, value: input.value });
  input.value = "";
}));
document.querySelectorAll("[data-undo]").forEach(b => b.addEventListener("click", () => vscode.postMessage({ type:"undoSecret", kind: b.dataset.undo })));
$("clearKey").addEventListener("click", () => vscode.postMessage({ type:"clearSecret", kind:"apiKey" }));
$("saveBtn").addEventListener("click", () => { clearBad(); msg("Saving\u2026"); vscode.postMessage({ type:"save", draft: collect(), activeCompany: $("activeCo").value }); });
$("revertBtn").addEventListener("click", () => { clearBad(); vscode.postMessage({ type:"revert" }); });
$("closeBtn").addEventListener("click", () => vscode.postMessage({ type:"close" }));
document.querySelectorAll("input[type=text],input[type=checkbox],select").forEach(el =>
  el.addEventListener(el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input", () => {
    if (!["addCo", "seed", "profileSel", "authUrl"].includes(el.id)) setDirty(true);
  }));

// Profile picker: switching asks the extension first so unsaved edits get a confirm.
$("profileSel").addEventListener("change", () => {
  const v = $("profileSel").value;
  vscode.postMessage({ type:"switch", name: v === "__new__" ? null : v, dirty });
});
function renderProfileSel(){
  const sel = $("profileSel"); sel.textContent = "";
  for (const p of S.profiles){
    const o = document.createElement("option"); o.value = p.name;
    o.textContent = p.name; sel.appendChild(o);
  }
  const n = document.createElement("option"); n.value = "__new__"; n.textContent = "\uFF0B New profile\u2026"; sel.appendChild(n);
  sel.value = S.isNew ? "__new__" : S.draft.name;
}

function permissions(){
  const out = {};
  document.querySelectorAll("#accessList select").forEach(s => { out[s.dataset.action] = s.value; });
  return out;
}
function renderAccess(values){
  const box = $("accessList"); box.textContent = "";
  for (const a of S.actions){
    const lab = document.createElement("label"); lab.textContent = a.title; lab.htmlFor = "perm-" + a.key;
    const sel = document.createElement("select"); sel.id = "perm-" + a.key; sel.dataset.action = a.key;
    for (const [v, t] of [["allow", "Allow"], ["ask", "Ask"], ["disallow", "Disallow"]]){
      const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o);
    }
    sel.value = (values && values[a.key]) || "disallow";
    sel.addEventListener("change", () => { setDirty(true); $("applyAllNote").textContent = ""; });
    box.appendChild(lab); box.appendChild(sel);
  }
}
// Pull client_id / tenant / scope out of the Microsoft authorize URL Kinetic
// redirects to. Decodes a few times so a URL nested inside another one works.
function parseAuthUrl(raw){
  let t = String(raw || "").trim();
  for (let i = 0; i < 3; i++){
    let d; try { d = decodeURIComponent(t.replace(/\\+/g, " ")); } catch { break; }
    if (d === t) break; t = d;
  }
  const tenant = (t.match(/login\\.(?:microsoftonline\\.com|microsoft\\.com|windows\\.net)\\/([^\\/?#\\s]+)/i) || [])[1] || "";
  const clientId = (t.match(/[?&]client_id=([^&#\\s]+)/i) || [])[1] || "";
  const scopeRaw = (t.match(/[?&]scope=([^&#]+)/i) || [])[1] || "";
  const scope = scopeRaw.split(/\\s+/).find(x => x && !["openid", "profile", "offline_access", "email"].includes(x.toLowerCase())) || "";
  const redirect = (t.match(/[?&]redirect_uri=([^&#\\s]+)/i) || [])[1] || "";
  return { tenant: ["common", "organizations", "consumers"].includes(tenant.toLowerCase()) ? "" : tenant, clientId, scope, redirect: /^https:\\/\\//i.test(redirect) ? redirect : "" };
}
$("fillFromUrl").addEventListener("click", () => {
  clearBad();
  const r = parseAuthUrl($("authUrl").value), got = [];
  if (r.clientId){ $("clientId").value = r.clientId; got.push("Client ID"); }
  if (r.tenant){ $("tenantId").value = r.tenant; got.push("Tenant"); }
  if (r.scope){ $("scope").value = r.scope; got.push("Scope"); }
  if (r.redirect){ $("redirectUri").value = r.redirect; got.push("Redirect"); }
  if (!got.length){ msg("No client_id, tenant or scope found in that URL.", true); markBad("authUrl"); return; }
  const missing = ["Client ID", "Tenant", "Scope"].filter(x => !got.includes(x));
  $("authUrl").value = "";
  setDirty(true);
  msg("Filled " + got.join(", ") + (missing.length ? " \u2014 still need " + missing.join(", ") : "") + ". Save to keep.", !!missing.length);
});
function renderSignIn(){
  const a = S.authState || {}, st = $("signInStatus"), btn = $("signInBtn");
  const usable = !S.isNew && S.draft.authType === "entra";
  btn.disabled = !usable;
  if (!usable){ st.textContent = "Save as Entra first."; st.className = "status muted"; }
  else if (a.state === "ok"){ st.textContent = "Signed in as " + a.account; st.className = "status ok"; }
  else { st.textContent = "Not signed in"; st.className = "status warn"; }
}
$("signInBtn").addEventListener("click", () => {
  if (dirty){ msg("Save first \u2014 sign-in uses the saved Client ID, Tenant and Scope.", true); return; }
  clearBad(); msg("Waiting for Microsoft sign-in\u2026");
  vscode.postMessage({ type:"signIn" });
});
$("applyAllBtn").addEventListener("click", () => vscode.postMessage({ type:"applyAccessAll", permissions: permissions() }));
document.querySelectorAll("[data-all]").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll("#accessList select").forEach(s => { s.value = b.dataset.all; });
  setDirty(true); $("applyAllNote").textContent = "";
}));

function render(){
  const d = S.draft;
  renderProfileSel();
  $("activeTag").hidden = !S.isActive;
  $("name").value = d.name || ""; $("serverUrl").value = d.serverUrl || ""; $("username").value = d.username || "";
  $("allCompaniesId").value = d.allCompaniesId || "";
  $("autoPush").checked = !!d.autoPush; $("autoClean").checked = !!d.autoClean;
  document.querySelectorAll('input[name=authType]').forEach(r => r.checked = r.value === d.authType);
  $("clientId").value = d.clientId || ""; $("tenantId").value = d.tenantId || ""; $("scope").value = d.scope || "";
  $("redirectUri").value = d.redirectUri || "";
  renderAccess(d.permissions); $("applyAllNote").textContent = "";
  $("bridgeFile").textContent = S.bridge.file;
  $("reqDir").textContent = S.bridge.requestDir || "(set after the first save, once a storage location exists)";
  known = (d.companies || []).slice(); checked = new Set(known);
  $("seed").value = known[0] || "";
  renderCompanies(); renderAuth(); renderSignIn(); secretStatus("password"); secretStatus("apiKey");
  setDirty(false);
}

window.addEventListener("message", e => {
  const m = e.data;
  if (m.type === "state"){ S = m; render(); msg(""); }
  else if (m.type === "pending"){ S.pending = m.pending; secretStatus("password"); secretStatus("apiKey"); setDirty(true); msg(""); }
  else if (m.type === "companies"){ addCompanies(m.companies, checked.size === 0); setDirty(true); msg("Fetched " + m.companies.length + " companies \u2014 check the ones to keep."); }
  else if (m.type === "busy"){ msg(m.text); }
  else if (m.type === "saved"){ msg("Saved."); }
  else if (m.type === "switchCancelled"){ renderProfileSel(); }
  else if (m.type === "authState"){ S.authState = m.authState; renderSignIn(); msg(""); }
  else if (m.type === "accessApplied"){
    $("applyAllNote").textContent = "Applied to " + m.count + " profiles.";
    msg("");
  }
  else if (m.type === "error"){ msg(m.message, true); markBad(m.field); }
});
vscode.postMessage({ type:"ready" });
</script></body></html>`}gd.exports={ProfilePanel:ys}});var bs=se((Sw,xd)=>{"use strict";var bd=[["Layout","layout"],["Events","events"],["DataViews","dataviews"],["Pages","pages"],["Rules","rules"],["ToolBar","tools"],["Orphans","orphans"]],wd=t=>/^dashboard$/i.test(t||""),xy={layout:["layout","pages"],events:["events"],rules:["rules"]};function vd(t,e){for(let n of e||[]){if(!n||!n.Id||!n.Property||!n.Name)continue;let r=String(n.Property).split("."),o=i=>{if(Array.isArray(i)){i.forEach(o);return}if(!(!i||typeof i!="object")){if(i.guid===n.Id||i.id===n.Id){let s=i;for(let c of r.slice(0,-1))s=s&&s[c];let a=r[r.length-1];s&&typeof s=="object"&&s[a]===n.Value&&(s[a]=n.Name)}for(let s of Object.values(i))s&&typeof s=="object"&&o(s)}};for(let i of xy[String(n.Type||"").toLowerCase()]||[])o(t[i])}return t}function Dy(t,{app:e,layer:n,subType:r,serverChangedOn:o}){if(!t||!t.Layout)throw new Error(`GetApp returned no Layout for ${e} / ${n}`);let i=r||t.Layout.viewType||"",s={};for(let[a,c]of bd)s[c]=t[a]??(c==="layout"?{}:[]);return wd(i)||(s.events=s.events.filter(a=>a&&a.mode)),vd(s,t.PatchInfo),{app:e,layer:n,subType:i,pulledAt:new Date().toISOString(),serverChangedOn:o||null,content:s}}function Ed(t,e){let n=t&&t.content;if(!n||!n.layout)throw new Error("Layer file has no content.layout");if(!e)throw new Error(`Layer ${t.layer} not found on the server`);let r=t.subType||n.layout.viewType||"Dashboard",o=JSON.parse(JSON.stringify(n.layout));if(wd(r))for(let i of o.components||[])i&&typeof i=="object"&&!i.layoutData&&(i.layoutData={flexLayout:!0,hostId:o.name});return{id:t.app,viewType:r,layout:o,pages:n.pages||[],orphans:n.orphans||[],tools:n.tools||[],commentText:"",deviceType:"Desktop",rules:n.rules||[],events:n.events||[],dataviews:n.dataviews||[],serializedEvents:null,applicationType:"view",subApplicationType:r,uxAppVersion:0,layerInfo:{...e,WIP:!0,HasDraftContent:!0,Content:null}}}function Cy(t,e){return(t||[]).find(n=>n&&(n.LayerName===e||n.LayerDescription===e))||null}function Sy(t,e){let n=Ed(t,e);return Object.assign(n.layerInfo,{WIP:!1,HasDraftContent:!1}),n}function Ay(t,e){let n={...t,LayerName:e,LayerDescription:e,IsNew:!0};return"IsPublished"in n&&(n.IsPublished=!1),"SysRevID"in n&&(n.SysRevID=0),"SysRowID"in n&&(n.SysRowID="00000000-0000-0000-0000-000000000000"),n}var Wo=t=>{let e=String(t||"").trim().toUpperCase();return/^V\d/.test(e)?"V":e};function ky(t,e,n=!1){let r=t.flatMap(s=>s.Layers||[]).filter(s=>s&&s.TypeCode==="KNTCCustLayer"&&!s.SystemFlag),o=r.filter(s=>Wo(s.LayerName)===Wo(e)),i=new Map;for(let s of o.length||n?o:r)i.set(s.Company||"",(i.get(s.Company||"")||0)+1);return i.size?[...i].sort((s,a)=>a[1]-s[1])[0][0]:null}var Iy=(t,e,n,r)=>Wo(e)==="PUBLISH"&&r||(ky(t,e,!!r)??n);function Ty(t,e,n){let r=/^V(\d+)_(.+)_(\d{8})_([A-Za-z]+)$/,o=String(t).match(r);if(!o)return null;let i=Math.max(...[t,...e].map(s=>String(s||"").match(r)).filter(s=>s&&s[2]===o[2]).map(s=>Number(s[1])));return`V${String(i+1).padStart(o[1].length,"0")}_${o[2]}_${n}_${o[4]}`}var $y=t=>({layout:t.layout||{},events:t.events||[],dataviews:t.dataviews||[],pages:t.pages||[],rules:t.rules||[],tools:t.tools||[],orphans:t.orphans||[]});function Ny(t,e){let n=(i,s,a)=>{if(i&&typeof i=="object"){let c=Object.keys(i);c.length||a.set(s,Array.isArray(i)?"[]":"{}");for(let l of c)n(i[l],`${s}/${l}`,a)}else a.set(s,JSON.stringify(i)??"null");return a},r=n(t,"",new Map),o=n(e,"",new Map);return[...new Set([...r.keys(),...o.keys()])].filter(i=>r.get(i)!==o.get(i)).length}xd.exports={layerKind:Wo,stampFor:Iy,toPublishRequest:Sy,newLayerRow:Ay,nextRevision:Ty,contentOfRequest:$y,differences:Ny,FIELD_MAP:bd,toLayerFile:Dy,toSaveRequest:Ed,findLayerRow:Cy,restorePatchTokens:vd}});var Es=se((Aw,Sd)=>{"use strict";var ws=require("fs"),Ho=require("path"),By=require("crypto"),{normalizeCode:vs}=Et(),Dd=t=>By.createHash("sha256").update(vs(t)).digest("hex");function Cd(t,e){let n=t&&Ho.relative(t,e);return!n||n.startsWith("..")||Ho.isAbsolute(n)?null:Ho.join(t,"_base",`${n}.sha256`)}function Ly(t,e,n){let r=Cd(t,e);if(r)try{ws.mkdirSync(Ho.dirname(r),{recursive:!0}),ws.writeFileSync(r,Dd(n),"utf-8")}catch{}}function Oy(t,e,n,r){if(vs(n)===vs(r))return!1;let o=Cd(t,e);try{return ws.readFileSync(o,"utf-8").trim()!==Dd(r)}catch{return!1}}Sd.exports={record:Ly,changedSince:Oy}});var Pd=se((kw,Md)=>{"use strict";var{describeBody:Nd,normalizeCode:xs}=Et(),{directiveToCanonicalText:Fy}=Lt(),Bd="00000000-0000-0000-0000-000000000000",Ad=[["EfxRefTable","TableID","table"],["EfxRefService","ServiceID","service"],["EfxRefAssembly","Assembly","assembly"],["EfxRefLibrary","LibraryRef","library"]],_y=["Description","Notes","Mode","Private","Disabled","AllowCustomCodeWidgets","AllowCustomCodeFunctions","DirectDBAccess"],kd=["Description","Kind","RequireTransaction","SingleRowMode","Private","Disabled","Notes"],My=t=>JSON.parse(JSON.stringify(t)),pt=(t,e)=>t&&Array.isArray(t[e])?t[e]:[],er=t=>String(t??"").trim(),Id=(t,e)=>er(t).toLowerCase()===er(e).toLowerCase(),yn=(t,e)=>pt(t,"EfxFunction").find(n=>n.FunctionID===e),Ds=(t,e)=>(t||null)===(e||null),Py={string:"System.String",bool:"System.Boolean",int:"System.Int32",long:"System.Int64",decimal:"System.Decimal",double:"System.Double",object:"System.Object"},Ry=t=>Py[t]||t;function Cs(t,e){return pt(t,"EfxFunctionSignature").filter(n=>n.FunctionID===e).sort((n,r)=>+!!n.Response-+!!r.Response||(n.Order||0)-(r.Order||0))}var Ss=t=>JSON.stringify(t.map(e=>[e.ArgumentName,Ry(er(e.DataType)),!!e.Response,!!e.Optional,e.DefaultValue||""]));function Td(t){let e=Nd(t);return e.kind==="flow"?`flow
${xs(Fy(e.xaml)||e.xaml)}`:`code
${xs(e.code)}
usings
${xs(e.usings)}`}var Ld=(t,e)=>Td(t)===Td(e),Od=t=>{let e=Nd(t.Body);return e.kind==="flow"?e.xaml:`${e.usings}
${e.code}`};function As(t,e){return{...t,LibraryID:e,SysRevID:0,SysRowID:Bd,RowMod:"A"}}var Uy=t=>t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),$d=(t,e,n)=>new RegExp(`\\b${Uy(e)}${n?"(Svc\\w*)?":""}\\b`,"i").test(t);function qy(t,e,n){let r=[],o=[...n];for(;o.length;){let i=o.pop();if(r.includes(i))continue;let s=yn(t,i);if(!s)throw new Error(`Function ${i} isn't in the source`);for(let a of Od(s).matchAll(/\bThisLib\s*\.\s*(\w+)/g))yn(t,a[1])&&!yn(e,a[1])&&o.push(a[1]);r.push(i)}return r.sort()}function jy(t,e,n,r){let o=pt(t,"EfxFunctionSignature"),i=o.filter(l=>l.FunctionID!==n),s=o.filter(l=>l.FunctionID===n),a=Math.max(0,...o.map(l=>Number(l.ParameterID)||0))+1,c=(l,u)=>l.ArgumentName===u.ArgumentName&&!!l.Response==!!u.Response;for(let l of r){let u=s.find(y=>c(y,l)),p={DataType:l.DataType,Optional:!!l.Optional,DefaultValue:l.DefaultValue??"",Order:l.Order||0};u?u.DataType!==p.DataType||!!u.Optional!==p.Optional||(u.DefaultValue||"")!==p.DefaultValue||(u.Order||0)!==p.Order?i.push({...u,RowMod:""},{...u,...p,RowMod:"U"}):i.push(u):i.push({LibraryID:e,FunctionID:n,Response:!!l.Response,ParameterID:a++,ArgumentName:l.ArgumentName,DataTypeInfo:l.DataTypeInfo||"",...p,SysRevID:0,SysRowID:Bd,BitFlag:0,RowMod:"A"})}for(let l of s)r.some(u=>c(l,u))||i.push({...l,RowMod:""},{...l,RowMod:"D"});return i}function Fd(t,e,n,r,o){let i=pt(t,"EfxLibrary")[0],s=My(e),a=pt(s,"EfxLibrary")[0];if(!i)throw new Error("The source has no library row");if(!a)throw new Error("The target has no library row");let c=E=>Array.isArray(s[E])?s[E]:s[E]=[],l=!o.functions,u=r?[`Create library ${n}`]:[],p=[],y=_y.filter(E=>{let S=E.startsWith("Allow")?!!i[E]&&!a[E]:E==="DirectDBAccess"?(i[E]||0)>(a[E]||0):r;return(l||S)&&i[E]!==void 0&&!Ds(i[E],a[E])});for(let E of y)a[E]=i[E];y.length&&u.push(`Set ${y.join(", ")}`);let A=l?pt(t,"EfxFunction").map(E=>E.FunctionID):qy(t,e,o.functions),C=A.map(E=>yn(t,E)).filter(Boolean).map(Od).join(`
`),B=new Set;for(let[E,S,N]of Ad){for(let U of pt(t,E)){let z=er(U[S]),f=z.split(/[.:]/).pop();if(!(l||N==="assembly"||(N==="library"?$d(C,z,!1):$d(C,f,N==="service"))))continue;N==="library"&&B.add(z);let x=c(E).find(O=>Id(O[S],z));if(!x){c(E).push(As(U,n)),u.push(`Add ${N} ${z}`);continue}let I=N==="table"?"Updatable":N==="library"?"Mode":null;I&&(l?!Ds(U[I],x[I]):I==="Updatable"&&U[I]&&!x[I])&&(x[I]=U[I]??null,x.RowMod="U",u.push(`Change ${N} ${z}`))}if(l)for(let U of c(E)){let z=er(U[S]);pt(t,E).some(f=>Id(f[S],z))||(o.deleteExtra?(U.RowMod="D",u.push(`Remove ${N} ${z}`)):p.push(`${N} ${z}`))}}for(let E of A){let S=yn(t,E),N=yn(s,E),U=Cs(t,E),z=Ss(U)===Ss(Cs(s,E));if(!N)c("EfxFunction").push({...As(S,n),Invalid:!1}),u.push(`Add function ${E}`);else{let f=[!Ld(S.Body,N.Body)&&"code",!z&&"signature",!kd.every(w=>Ds(S[w],N[w]))&&"settings"].filter(Boolean);if(!f.length)continue;f.includes("code")&&(N.Body=S.Body);for(let w of kd)S[w]!==void 0&&(N[w]=S[w]);N.RowMod="U",u.push(`Update function ${E} (${f.join(", ")})`)}z||(s.EfxFunctionSignature=jy(s,n,E,U))}if(l)for(let E of c("EfxFunction"))A.includes(E.FunctionID)||(o.deleteExtra?(E.RowMod="D",u.push(`Delete function ${E.FunctionID}`)):p.push(`function ${E.FunctionID}`));r?a.RowMod="A":u.length&&(a.RowMod="U");let P=new Set(["EfxLibrary","EfxFunction","EfxFunctionSignature",...Ad.map(E=>E[0])]),q=l?Object.keys(t).filter(E=>!P.has(E)&&Array.isArray(t[E])&&t[E].length):[];return{tableset:s,changes:u,extras:p,needsLibraries:[...B],notCopied:q}}function _d(t,e){let n=JSON.parse(JSON.stringify(t).replace(/("(?:LibraryID|OriginalID)":)"@library"/g,(o,i)=>i+JSON.stringify(e))),r=pt(n,"EfxLibrary")[0];if(!r)throw new Error("GetDefaults returned no EfxLibrary row");return Object.assign(r,{RowMod:"A",AllowCustomCodeFunctions:!0}),r.DirectDBAccess||(r.DirectDBAccess=2),n.EfxFunction=[],n.EfxFunctionSignature=[],n}function Wy(t,e,n){let r=Fd(t,_d(e,n),n,!0,{functions:null,deleteExtra:!0}),o=t.EfxLibrary[0].SharedWithGroup;o!==void 0&&(r.tableset.EfxLibrary[0].SharedWithGroup=o);let i=pt(t,"EfxLibraryMapping").map(s=>As(s,n));return i.length&&(r.tableset.EfxLibraryMapping=i,r.changes.push(`Allow it in ${i.length} company(s)`)),r.notCopied=r.notCopied.filter(s=>s!=="EfxLibraryMapping"),r}var Hy=t=>pt(t,"EfxLibraryMapping").filter(e=>e.Allowed===!0).map(e=>er(e.Company)).sort().join(",");Md.exports={plan:Fd,newLibrary:_d,rebuildPlan:Wy,allowedCompanies:Hy,signature:Cs,sigKey:Ss,sameBody:Ld,functionRow:yn}});var Vd=se((Iw,Hd)=>{"use strict";var We=require("fs"),Rd=require("path"),$e=Pd(),Ft=$r(),ft=Et(),Ud=Wr(),Ae=bs(),qd=rs(),{EpicorClient:jd}=sr(),{BpmClient:Vy,directiveTypeLabel:zy,definitionFor:Wd,customCodeBody:Ky,typeFromName:Gy}=zt(),{KineticMetaFXClient:Yy}=Fr(),Ct="TempRebuild",Is=2e5;function ks(t){let e=JSON.stringify(t);return e&&e.length>Is?{truncated:!0,preview:e.slice(0,Is)}:t}function Ts(t){if(!(t==null||t===!1||t===0||typeof t=="string"&&!t.trim())){if(Array.isArray(t)){let e=t.map(Ts).filter(n=>n!==void 0);return e.length?e:void 0}if(typeof t=="object"){let e={};for(let[n,r]of Object.entries(t)){if(["SysRevID","SysRowID","RowMod","BitFlag"].includes(n))continue;let o=Ts(r);o!==void 0&&(e[n]=o)}return Object.keys(e).length?e:void 0}return t}}function Jy(t,e){let{api:n,client:r,bpm:o,str:i,idArg:s,segArg:a,bpmSourceArg:c,backupPath:l,profileRoot:u,resolveInRoot:p,relToRoot:y,dirtyConflict:A,DIRTY_MSG:C,metafx:B}=e,P=D=>[D.library].filter(Boolean).map(String);async function q(...D){for(let $ of D)n.treeProvider().invalidateCache($),n.pulledTablesets.delete($);n.clearSearchCache();try{await n.treeProvider().refresh()}catch{}}async function E(D){let $=await r().getLibraryList();if(!$.length)throw new Error("Epicor returned an empty library list");return $.some(v=>v.LibraryID.toLowerCase()===D.toLowerCase())}function S(D,$,v){let d=l(D,"Libraries",`${$}.json`);return We.writeFileSync(d,Ud.stringify(v),"utf-8"),d}t.check_function={action:"read",async run(D){let $=s(D,"library"),v=s(D,"function"),d=await r().getLibrary($),m=d&&$e.functionRow(d,v);if(!m)throw new Error(`${$}.${v} not found`);let h=ft.describeBody(m.Body);if(h.kind==="flow"||h.unparsedFlow)return{ok:!0,checked:!1,summary:"not checked: it's a widget flow, which Epicor compiles on save"};let b=D.code,T=0,k=null;if(typeof b!="string"){if(k=Rd.join(e.efxDir(),$,`${v}.cs`),!We.existsSync(k))throw new Error(`No local file for ${$}.${v}. Pull it, or pass code`);let M=n.stripGeneratedHeaderInfo(We.readFileSync(k,"utf-8"));b=M.content,T=M.lineOffset}let F={...d,EfxFunction:d.EfxFunction.map(M=>M.FunctionID===v?M:{...M,Body:""})},_=(await o().checkSnippet(b,{FunctionKind:3,SupportsAdvancedFeatures:!0,EfxLibrary:F,EfxCurrentFunctionId:v})).map(M=>({...M,line:M.line==null?null:M.line+T})),R=_.filter(M=>M.severity==="error").length;return{ok:!0,checked:!0,errors:R,diagnostics:_,...k?{file:k}:{},summary:`${$}.${v}: ${R?`${R} error(s)`:"compiles"}`}}},t.validate_directive={action:"read",async run(D){let $=p(i(D,"file"),["BPM",Rd.join("Widgets","BPM")]);if(!We.existsSync($))throw new Error("File not found. Pull the directive first");let v=await n.resolveMapping($);if(!v||!v.isBpm)throw new Error("Not a pulled BPM directive file");let d=v.source||"BO",m=d==="DQ"?null:Wd(d,await o().getBpmMethod(d,v.bpmMethodCode),v.directiveId);if(!m)return{ok:!0,checked:!1,summary:d==="DQ"?"not checked: Epicor can't check updatable BAQ directives":"not checked: Epicor didn't describe this method or table"};let h=n.stripGeneratedHeaderInfo(We.readFileSync($,"utf-8")),b=(await o().checkSnippet(h.content,m,/-c\d+$/.test(v.nodeId||""))).map(k=>({...k,line:k.line==null?null:k.line+h.lineOffset})),T=b.filter(k=>k.severity==="error").length;return{ok:!0,checked:!0,errors:T,diagnostics:b,summary:T?`${T} error(s)`:"compiles"}}},t.push_code={action:"push",libraries:P,async run(D,$){let v=s(D,"library"),d=Array.isArray(D.functions)?D.functions:[];if(!d.length||d.some(h=>!h||!h.function||typeof h.code!="string"))throw new Error('"functions" is a list of { function, code }');let m=await e.withEditableLibrary(v,$,async h=>{let b=d.map(M=>{let G=$e.functionRow(h,M.function);if(!G)throw new Error(`${v}.${M.function} not found`);let ee=ft.describeBody(G.Body);if(ee.kind==="flow"||ee.unparsedFlow)throw new Error(`${v}.${M.function} is a widget flow. Use get_flow and push_widgets`);return We.writeFileSync(l($,v,`${M.function}.cs`),ee.code||"","utf-8"),{functionId:M.function,code:M.code,usings:ee.usings}}),T=[],k=await r().applyFunctionsViaWrapper(v,b,h).catch(M=>{if(/HTTP 404/.test(M.message))return{oldWrapper:!0};throw M});if(k.oldWrapper){let M=await r().getLibraryExact(v);M.EfxLibrary[0].RowMod="U";for(let G of b)Object.assign($e.functionRow(M,G.functionId),{Body:jd.packCode(G.code,G.usings||""),RowMod:"U"});T=(await r().applyExact(M)).errors}else k.saved||(T=b.flatMap(M=>((k.perFunction[M.functionId]||{}).errors||[]).map(G=>`${M.functionId}: ${G}`)));let F=await r().getLibrary(v),_=b.filter(M=>ft.normalizeCode(jd.extractCode($e.functionRow(F,M.functionId).Body).code)!==ft.normalizeCode(M.code)).map(M=>M.functionId),R=!T.length&&!_.length;return{ok:R,errors:[...new Set(T)],backupFolder:e.backupFolder($),summary:R?`saved ${b.length} function(s) in ${v}`:T.length?"Epicor refused it, so nothing was saved":`saved, but ${_.join(", ")} doesn't match what was sent`}});return await q(v),e.withDemoteInfo(m.value,m,v)}};async function N(D,$,v,d,m,h){let b=r(),T,k=!1;await E(v)?T=await b.getLibraryExact(v):(k=!0,T=$e.newLibrary(await b.getDefaults(),v));let F=$e.plan(D,T,v,k,d),_={library:v,changes:F.changes,onlyHere:F.extras},R=(ne,le,he,ge)=>({ok:ne,saved:le,verified:he,..._,summary:ge}),M=[];for(let ne of F.needsLibraries)await E(ne)||M.push(ne);if(M.length)return R(!1,!1,!1,`nothing was changed: ${v} uses ${M.join(", ")}, which this profile doesn't have. Sync that first`);if(!F.changes.length)return R(!0,!1,!0,`${v} already matches ${$}`);let G=T.EfxLibrary[0],ee=!k&&!!G.Published;if(m)return R(!0,!1,!1,`preview: ${F.changes.length} change(s)${ee?", and the library is promoted":""}. Nothing was changed`);if(!k&&G.Frozen&&!ee)throw new Error(`${v} is read-only (frozen) without being promoted. rebuild_library fixes that`);k||(_.snapshot=S(h,v,T));let K=async()=>{let ne=null;try{let fe=await b.applyExact(F.tableset);_.diagnostics=fe.diagnostics,fe.errors.length&&(ne=`Epicor refused it, so nothing was changed: ${fe.errors[0]}`)}catch(fe){ne=`not saved: ${fe.message}`}let le=null;try{le=$e.plan(D,await b.getLibraryExact(v),v,!1,d).changes}catch{}let he=!!le&&!le.length,ge=!ne||he,Jt=he?`${v} now matches ${$}`:ne||(le?`saved, but it still differs: ${le.join("; ")}`:"saved, but it couldn't be read back to check");return R(ge&&he,ge,he,Jt)},Z;if(ee){let ne=await e.withEditableLibrary(v,h,async()=>(F=$e.plan(D,await b.getLibraryExact(v),v,!1,d),K()));Z=e.withDemoteInfo(ne.value,ne,v)}else Z=await K(),k&&Z.saved&&(Z.summary+=". It's new, so it isn't promoted");return F.notCopied.length&&(Z.summary+=`. Not copied: ${F.notCopied.join(", ")}`),await q(v),Z}t.sync_library={action:"push",preview:!0,needs:D=>[{action:"create"},...D.deleteExtra?[{action:"delete"}]:[],{action:"read",profile:D.from}],libraries:P,async run(D,$){let v=s(D,"library"),d=i(D,"from"),m=await(await e.makeProfileClient(d,D.fromCompany)).getLibraryExact(v),h=Array.isArray(D.functions)&&D.functions.length?D.functions.map(String):null;return N(m,d,v,{functions:h,deleteExtra:!!D.deleteExtra&&!h},!!D.preview,$)}},t.apply_function={action:"push",needs:D=>[{action:"read",profile:D.from}],libraries:P,async run(D,$){let v=s(D,"library"),d=s(D,"function"),m=i(D,"from"),h=await(await e.makeProfileClient(m,D.fromCompany)).getLibrary(v),b=h&&$e.functionRow(h,d);if(!b)throw new Error(`${v}.${d} not found on ${m}`);let T=await e.withEditableLibrary(v,$,async k=>{let F=$e.functionRow(k,d);if(!F)throw new Error(`${v}.${d} doesn't exist here. sync_library with functions: ["${d}"] creates it and brings what it needs`);We.writeFileSync(l($,v,`${d}.body`),String(F.Body||""),"utf-8"),await r().saveFunctionBody(v,d,b.Body);let _=await r().getLibrary(v),R=$e.functionRow(_,d),M=!!R&&$e.sameBody(b.Body,R.Body),G=$e.sigKey($e.signature(h,d))===$e.sigKey($e.signature(_,d));return{ok:M,verified:M,signatureDiffers:!G,backupFolder:e.backupFolder($),summary:`${M?`${v}.${d} matches ${m}`:`saved ${v}.${d}, but it doesn't match ${m}`}${G?"":". The signatures differ, only code was copied"}`}});return await q(v),e.withDemoteInfo(T.value,T,v)}},t.snapshot_library={action:"read",async run(D,$){let v=s(D,"library");return{file:S($,v,await r().getLibraryExact(v)),summary:`saved a snapshot of ${v}`}}};function U(D){let $=p(i(D,"file"),["_backup"]),v=Ud.parse(We.readFileSync($,"utf-8")),d=v&&v.EfxLibrary&&v.EfxLibrary[0]&&v.EfxLibrary[0].LibraryID;if(!d)throw new Error("Not a library snapshot");return{ts:v,id:d}}t.restore_library={action:"push",preview:!0,needs:()=>[{action:"create"},{action:"delete"}],libraries:D=>{try{return[U(D).id]}catch{return[]}},async run(D,$){let{ts:v,id:d}=U(D);return N(v,"the snapshot",d,{functions:null,deleteExtra:!0},!!D.preview,$)}};async function z(D){let $=[];try{$.push(...await r().uninstallLibrary(D))}catch(v){$.push(v.message)}if(await E(D)){try{let v=await r().getLibraryExact(D);v.EfxLibrary[0].RowMod="D",$.push(...(await r().applyExact(v)).errors)}catch(v){$.push(v.message)}if(await E(D))throw new Error(`Epicor didn't delete ${D}${$.length?`: ${[...new Set($)].join("; ")}`:""}`)}}async function f(D,$){let v=r(),d=$e.rebuildPlan(D,await v.getDefaults(),$),m=null;try{m=(await v.applyExact(d.tableset)).errors[0]||null}catch(T){m=T.message}let h;try{h=await v.getLibraryExact($)}catch(T){throw new Error(m||T.message)}let b=$e.plan(D,h,$,!1,{functions:null,deleteExtra:!0}).changes;if($e.allowedCompanies(D)!==$e.allowedCompanies(h)&&b.push("which companies can use it"),b.length)throw new Error(m||`it still differs: ${b.join("; ")}`)}let w=async()=>{try{return await z(Ct),""}catch(D){return`. ${Ct} is still there: ${D.message}`}};t.rebuild_library={action:"delete",preview:!0,needs:D=>[{action:"create"},...D.promote===!1?[]:[{action:"promote"}]],async run(D,$){let v=s(D,"library"),d=D.promote!==!1,m=await r().getLibraryExact(v),h=m.EfxLibrary[0],b=h.LibraryID;if(h.Published)throw new Error(`${b} is promoted, which is why it's read-only. demote_library is enough`);if(!h.Frozen)throw new Error(`${b} isn't read-only, so there's nothing to rebuild`);let T=$e.rebuildPlan(m,await r().getDefaults(),b),k={library:b,steps:[`Create ${Ct} as a trial copy`,`Delete ${b}`,...T.changes,...d?[`Promote ${b}`]:[],`Delete ${Ct}`]};if(T.notCopied.length)return{ok:!1,...k,summary:`nothing was changed: ${b} has ${T.notCopied.join(", ")}, which can't be recreated`};if(await E(Ct))return{ok:!1,...k,summary:`nothing was changed: ${Ct} is left from an earlier rebuild. Check it isn't needed, then delete it`};if(D.preview)return{ok:!0,...k,summary:"preview. Nothing was changed"};k.snapshot=S($,b,m);let F=async G=>(await q(b,Ct),{ok:!1,...k,summary:G}),_=`${Ct} still has a working copy, and restore_library can put it back from ${k.snapshot}`;try{await f(m,Ct)}catch(G){return F(`${b} wasn't touched, the trial copy failed: ${G.message}${await w()}`)}try{await z(b)}catch(G){try{await r().getLibraryExact(b)}catch{return F(`${b} MAY BE DELETED, it couldn't be read to check: ${G.message}. ${_}`)}return F(`${G.message}${await w()}`)}try{await f(m,b).catch(()=>f(m,b))}catch(G){return F(`${b} WAS DELETED AND ISN'T FULLY BACK: ${G.message}. ${_}`)}let R=`${b} was rebuilt and matches the old one`,M=!0;if(d)try{await r().promoteToProduction(b),R+=", and it's promoted"}catch(G){M=!1,R+=`. PROMOTE FAILED, promote it yourself: ${G.message}`}return R+=await w(),h.Owner&&(R+=`. You own it now (it was ${h.Owner})`),await q(b,Ct),{ok:M,...k,summary:R}}},t.delete_library={action:"delete",async run(D,$){let v=await r().getLibraryExact(s(D,"library")),d=v.EfxLibrary[0],m=d.LibraryID;if(d.Published)throw new Error(`${m} is promoted. demote_library first`);let h=S($,m,v);return await z(m),await q(m),{snapshot:h,summary:`deleted ${m}. restore_library can put it back from the snapshot`}}};async function x(D){if(D.library&&D.function){let $=s(D,"library"),v=s(D,"function"),d=await r().getLibrary($),m=d&&$e.functionRow(d,v);if(!m)throw new Error(`${$}.${v} not found`);let h=ft.describeBody(m.Body);if(h.kind!=="flow")throw new Error(`${$}.${v} is code, not a widget flow`);return{body:h.xaml,desc:h,raw:m.Body,lib:d.EfxLibrary[0],library:$,id:v,meta:{kind:"efx",libraryId:$,functionId:v}}}if(D.method&&D.directiveId){let $=c(D),v=i(D,"method"),d=i(D,"directiveId"),m=await o().getExact($,v),h=(m.BpDirective||[]).find(b=>String(b.DirectiveID).toLowerCase()===d.toLowerCase());if(!h)throw new Error(`Directive ${d} not found on ${v}`);return{body:String(h.Body||""),ts:m,row:h,source:$,method:v,meta:{kind:"bpm",source:$,bpMethodCode:v,directiveId:h.DirectiveID,directiveType:h.DirectiveType,name:h.Name}}}throw new Error("Give library + function, or method + directiveId")}function I(D){let $=Ft.summarize(D);if(!$)throw new Error("This flow can't be read");return $}t.get_flow={action:"read",async run(D){let $=await x(D),v=I($.body),d=[];for(let m of v.codeNodes){let h=await n.writeWidgetFile({meta:$.meta,nodeId:m.id,label:m.label,code:m.code},u(),!!D.overwrite);d.push({nodeId:m.id,label:m.label,file:y(h.filePath),...h.kept?{keptLocal:!0}:{}})}return{widgets:v.nodeCount,version:v.version,codeWidgets:d,flow:v.text,editable:Ft.editable($.body),summary:`read a flow of ${v.nodeCount} widget(s)`}}};async function L(D,$,v,d,m){let h=D.BpDirective.indexOf($);D.BpDirective.splice(h+1,0,{...$,...v,RowMod:"U"});let b=await o().update(D);if(b.length)throw new Error(b.join("; "));return O(d,m),((await o().getBpmMethod(d,m)).BpDirective||[]).find(k=>k.DirectiveID===$.DirectiveID)||null}function O(D,$){if(D!=="BO")return n.bpmTreeProvider().invalidateSource(D);let v=String($).split(".");v.length>=3&&n.bpmTreeProvider().invalidateService(v[0].toUpperCase(),v[1],v[2])}t.edit_flow={action:"push",async run(D,$){let v=await x(D);if(I(v.body).version!==i(D,"version"))throw new Error("The flow changed since get_flow. Get it again, then edit");let d=Ft.applyEdits(v.body,D.edits),m;if(v.library){if(v.lib.Published||v.lib.Frozen)throw new Error(`${v.library} is ${v.lib.Published?"promoted":"read-only (frozen)"}. Flow settings are only edited in an open library`);We.writeFileSync(l($,v.library,`${v.id}.body`),String(v.raw||""),"utf-8"),await r().saveFunctionBody(v.library,v.id,ft.packFlowXaml(v.desc,d)),await q(v.library),m=(await x(D)).body}else{We.writeFileSync(l($,"BPM",n.bpmMethodDirName(v.method),`${v.row.DirectiveID}.body.xml`),v.body,"utf-8");let T=await L(v.ts,v.row,{Body:d},v.source,v.method);m=T&&T.Body}let h=Ft.summarize(m),b=!!h&&h.text===Ft.summarize(d).text;return{ok:b,saved:!0,verified:b,version:h&&h.version,flow:h&&h.text,backupFolder:e.backupFolder($),summary:b?`changed ${D.edits.length} setting(s)`:"saved, but the server copy doesn't match what was sent. get_flow to see it"}}},t.push_widgets={action:"push",needs:D=>D.force?[{action:"overwrite"}]:[],libraries:D=>(Array.isArray(D.files)?D.files:[]).map($=>String($).replace(/\\/g,"/").split("/")).filter($=>$[0]==="Widgets"&&$[1]!=="BPM"&&$.length>2).map($=>$[1]),async run(D,$){let v=Array.isArray(D.files)?D.files.map(String):[];if(!v.length)throw new Error('"files" is the list of widget files from get_flow');let d=[],m=[],h=[];for(let T of v){let k={file:T,ok:!1};d.push(k);try{let F=p(T,["Widgets"]);if(!We.existsSync(F))throw new Error("File not found. get_flow writes it");if(A(F))throw new Error(C);let _=await n.resolveMapping(F);if(!_||!_.isWidgetCode)throw new Error("Not a widget file from get_flow");let R=n.stripGeneratedHeaderInfo(We.readFileSync(F,"utf-8")).content,M=_.widgetMeta,G=M.kind==="efx"?{library:M.libraryId,function:M.functionId}:{source:M.source,method:M.bpMethodCode,directiveId:M.directiveId},ee=async()=>{let K=await x(G),Z=I(K.body).codeNodes.find(he=>he.id===_.nodeId);if(!Z)throw new Error(`Widget ${_.nodeId} isn't in the flow any more`);D.force||e.refuseIfChanged(F,R,Z.code);let ne=Ft.setNodeCode(K.body,_.nodeId,R);K.library?(We.writeFileSync(l($,K.library,`${K.id}.body`),String(K.raw||""),"utf-8"),await r().saveFunctionBody(K.library,K.id,ft.packFlowXaml(K.desc,ne))):(We.writeFileSync(l($,"BPM",n.bpmMethodDirName(K.method),`${K.row.DirectiveID}.body.xml`),K.body,"utf-8"),await L(K.ts,K.row,{Body:ne},K.source,K.method));let le=I((await x(G)).body).codeNodes.find(he=>he.id===_.nodeId);if(!le||ft.normalizeCode(le.code)!==ft.normalizeCode(R))throw new Error("Saved, but the server copy doesn't match the file");n.recordBase(F,R)};if(M.kind==="efx"){let K=await e.withEditableLibrary(M.libraryId,$,ee);K.demoted&&m.push(M.libraryId),K.repromoteError&&h.push(K.repromoteError),await q(M.libraryId)}else await ee();k.ok=!0,k.message=`Pushed widget ${_.nodeId}`}catch(F){k.message=F.message}}let b=d.filter(T=>T.ok).length;return{ok:b===d.length&&!h.length,results:d,demoted:m,notes:h,backupFolder:e.backupFolder($),summary:`pushed ${b} of ${d.length} widget(s)${h.length?`. ${h.join(" ")}`:""}`}}},t.list_directive_groups={action:"read",async run(D){let $=await o().getDirectiveGroups(D.source?c(D):"");return{count:$.length,groups:$}}},t.new_directive={action:"create",async run(D){let $=c(D),v=i(D,"name"),d=D.code;if(typeof d!="string"||!d.trim())throw new Error('Missing argument "code"');let m=i(D,"group",{optional:!0})||"",h=D.enabled===!0,b=Gy($,D.type);if(b===void 0)throw new Error($==="DB"?"Data directives are InTran or Standard":"Method directives are Pre, Base or Post");let T=await o().getExact($,i(D,"method")),k=(T.BpMethod||[])[0];if(!k)throw new Error(`${D.method} not found in Epicor`);let F=k.BpMethodCode,_=ge=>ge.DirectiveType===b&&String(ge.Name||"").trim().toLowerCase()===v.toLowerCase(),R=new Set((T.BpDirective||[]).map(ge=>ge.DirectiveID));if((T.BpDirective||[]).some(_))throw new Error(`${F} already has a ${zy($,b)} directive named "${v}"`);let M=await o().getNewDirective(T,$,F,b),G=(M&&M.BpDirective||[]).filter(ge=>ge.RowMod==="A");if(G.length!==1)throw new Error("Epicor didn't return one new directive");let ee=Wd($,T,G[0].DirectiveID);if(ee){let ge=await o().checkSnippet(d,ee);if(ge.some(Jt=>Jt.severity==="error"))return{ok:!1,saved:!1,diagnostics:ge,summary:"the code has errors, so nothing was created"}}Object.assign(G[0],{Name:v,DirectiveGroup:m,IsEnabled:h,Body:Ky(G[0].DirectiveID,d)});let K;try{K=await o().update(M)}catch(ge){K=[ge.message]}let Z=await o().getBpmMethod($,F).catch(ge=>(K.push(`couldn't read it back: ${ge.message}`),null)),ne=Z&&(Z.BpDirective||[]).find(ge=>_(ge)&&!R.has(ge.DirectiveID));if(!ne)return{ok:!1,saved:!1,summary:K.join("; ")||"Epicor took the save but the directive isn't there"};O($,F);let le=Ft.summarize(ne.Body),he=!K.length&&!!ne.IsEnabled===h&&(ne.DirectiveGroup||"")===m&&!!le&&le.codeNodes.length===1&&ft.normalizeCode(le.codeNodes[0].code)===ft.normalizeCode(d);return{ok:he,saved:!0,verified:he,directiveId:ne.DirectiveID,method:F,enabled:!!ne.IsEnabled,summary:(he?`created "${v}" on ${F}, ${h?"enabled":"disabled"}`:K.length?`created, but Epicor said: ${K.join("; ")}`:"created, but the server copy doesn't match what was sent")+(ee?"":". The code wasn't checked first")}}},t.apply_directive={action:"push",needs:D=>[{action:"read",profile:D.from}],async run(D,$){let v=c(D),d=i(D,"method"),m=i(D,"from"),h=(G,ee)=>(G.BpDirective||[]).find(K=>String(K.DirectiveID).toLowerCase()===ee.toLowerCase()),b=h(await new Vy(await e.makeProfileClient(m,D.fromCompany)).getBpmMethod(v,d),i(D,"fromDirectiveId"));if(!b)throw new Error(`Directive ${D.fromDirectiveId} not found on ${m}`);let T=await o().getExact(v,d),k=h(T,i(D,"directiveId"));if(!k)throw new Error(`Directive ${D.directiveId} not found here`);We.writeFileSync(l($,"BPM",n.bpmMethodDirName(d),`${k.DirectiveID}.body.xml`),String(k.Body||""),"utf-8");let F=await L(T,k,{Body:b.Body},v,d),_=Ft.summarize(b.Body),R=F&&Ft.summarize(F.Body),M=_&&R?_.text===R.text:!!F&&F.Body===b.Body;return{ok:M,saved:!0,verified:M,backupFolder:e.backupFolder($),summary:M?`"${k.Name}" matches ${m}. Enabled, order and group weren't touched`:`saved "${k.Name}", but it doesn't match ${m}`}}},t.list_baqs={action:"read",async run(D){let $=String(D.filter||"").toLowerCase(),v=(await r().listBaqs()).filter(d=>!$||`${d.QueryID} ${d.Description||""}`.toLowerCase().includes($));return{count:v.length,baqs:v.slice(0,1e3).map(d=>({baq:d.QueryID,description:d.Description||"",updatable:!!d.Updatable})),truncated:v.length>1e3}}},t.get_baq={action:"read",async run(D){return{baq:D.baq,definition:ks(Ts(await r().getBaq(i(D,"baq"))))}}},t.run_baq={action:"baq",async run(D){let $=i(D,"baq"),v=e.intArg(D,"top",1,5e3,200),d=await r().runBaq($,D.params&&typeof D.params=="object"?D.params:{},v),m=[],h=Is;for(let b of d){let T=JSON.stringify(b).length;if(T>h)break;h-=T,m.push(b)}return{baq:$,rowCount:m.length,moreRows:m.length<d.length||d.length>=v,rows:m,summary:`${m.length} row(s) from ${$}`}}};let V=D=>D.LayerName||D.LayerDescription;async function j(D,$,v,d){return Ae.toLayerFile(await D.getAppForLayer($,v),{app:$,layer:v,subType:d}).content}async function W(D,$){let v=await D.getApplicationInfo($);if(!v)throw new Error(`App ${$} not found`);return v.SubType||""}async function H(D,$,v,d,m,h,b){let T=Ae.toSaveRequest({app:$,layer:v,subType:d,content:m},h),k=null;try{await D.saveAppRequest(T)}catch(R){k=R.message}if(!!!Ae.findLayerRow(await D.getLayers($),v))return{ok:!1,saved:!1,summary:k?`not created: ${k}`:`Epicor accepted it, but ${v} isn't on ${$}`};let _=null;try{_=Ae.differences(await j(D,$,v,d),Ae.contentOfRequest(T))}catch{}return{ok:_===0,saved:!0,verified:_===0,app:$,layer:v,summary:_===0?`created ${v} ${b}, as a draft`:_===null?`created ${v}, but it couldn't be read back to check`:`created ${v}, but it differs in ${_} place(s) from what was sent`}}let X=()=>(n.getProfiles().find(D=>D.name===n.getActiveProfileName())||{}).allCompaniesId||"";t.rev_layer={action:"layers",async run(D){let $=a(D,"app"),v=a(D,"from"),d=await B(),m=await d.getLayers($),h=Ae.findLayerRow(m,v);if(!h)throw new Error(`Layer ${v} not found on ${$}`);let b=new Date,T=`${b.getFullYear()}${String(b.getMonth()+1).padStart(2,"0")}${String(b.getDate()).padStart(2,"0")}`,k=D.name?a(D,"name"):Ae.nextRevision(v,m.map(V),T);if(!k)throw new Error(`${v} isn't named V#_mod_date_initials, so give the new layer's name`);if(Ae.findLayerRow(m,k))throw new Error(`${$} already has a layer ${k}`);let F=await W(d,$),_=Ae.newLayerRow(h,k);return Ae.layerKind(v)!==Ae.layerKind(k)&&(_.Company=Ae.stampFor(await d.listApps(),k,d.config.company,X())),{company:_.Company,...await H(d,$,k,F,await j(d,$,v,F),_,`from ${v}`)}}},t.new_layer={action:"layers",async run(D){let $=a(D,"app"),v=a(D,"name"),d=await B(),m=await d.getLayers($);if(Ae.findLayerRow(m,v))throw new Error(`${$} already has a layer ${v}`);let h=await d.listApps(),b=h.find(_=>_.Id===$);if(!b)throw new Error(`App ${$} not found`);let T=typeof D.layerCompany=="string"?D.layerCompany:Ae.stampFor(h,v,d.config.company,X()),k=b.SubType||"",F={...d._buildLayerInfo($,{layerDescription:v,isNew:!0},!0),Company:T};return{company:T,...await H(d,$,v,k,await j(d,$,null,k),F,`on ${$}`)}}},t.publish_layer={action:"publish",async run(D,$){let v=a(D,"app"),d=a(D,"layer"),m=await B(),h=Ae.findLayerRow(await m.getLayers(v),d);if(!h)throw new Error(`Layer ${d} not found on ${v}`);if("WIP"in h&&!h.WIP&&!h.HasDraftContent)throw new Error(`${d} has no draft to publish. Nothing was changed`);let b=await W(m,v),T={app:v,layer:d,subType:b,content:await j(m,v,d,b)},k=Ae.toPublishRequest(T,h);We.writeFileSync(l($,"KineticLayers",v,`${d}.json`),JSON.stringify({row:h,file:T},null,2),"utf-8");try{await m.publishAppRequest(k)}catch(M){return{ok:!1,saved:!1,summary:`not published: ${M.message}`}}let F=Ae.findLayerRow(await m.getLayers(v).catch(()=>[]),d),_=!!F&&!F.WIP&&!F.HasDraftContent,R=null;try{R=Ae.differences(await j(m,v,d,b),Ae.contentOfRequest(k))}catch{}return{ok:_&&R===0,saved:!0,verified:_&&R===0,backupFolder:e.backupFolder($),summary:_?R===0?`published ${v} / ${d}`:R===null?"published, but it couldn't be read back to check":`published, but the server copy differs in ${R} place(s)`:`Epicor accepted it, but ${d} still shows a draft. Check it in App Studio`}}};async function Y(D,$){return new Yy((await e.makeProfileClient(D,$)).config)}t.apply_layer={action:"layers",needs:D=>[{action:"read",profile:D.from}],async run(D,$){let v=a(D,"app"),d=a(D,"fromLayer"),m=D.layer?a(D,"layer"):d,h=i(D,"from"),b=await Y(h,D.fromCompany),T=await B(),k=Ae.findLayerRow(await T.getLayers(v),m);if(!k)throw new Error(`Layer ${m} doesn't exist here. new_layer creates it`);let F=await W(b,v),_=Ae.toSaveRequest({app:v,layer:m,subType:F,content:await j(b,v,d,F)},k);We.writeFileSync(l($,"KineticLayers",v,`${m}.json`),JSON.stringify(await T.getAppForLayer(v,m),null,2),"utf-8"),await T.saveAppRequest(_);let R=null;try{R=Ae.differences(await j(T,v,m,F),Ae.contentOfRequest(_))}catch{}return{ok:R===0,saved:!0,verified:R===0,backupFolder:e.backupFolder($),summary:R===0?`${m} matches ${h}, saved as a draft`:R===null?"saved as a draft, but it couldn't be read back to check":`saved as a draft, but it differs from ${h} in ${R} place(s)`}}},t.compare_layers={action:"read",needs:D=>[{action:"read",profile:D.other}],async run(D){let $=i(D,"other"),[v,d]=[await B(),await Y($,D.otherCompany)],m=F=>F&&{layer:F.LayerName,company:F.Company,published:F.IsPublished,draft:F.HasDraftContent,updated:F.LastUpdated,by:F.LastUpdatedBy};if(D.app&&D.layer){let F=a(D,"app"),_=a(D,"layer"),R=D.otherLayer?a(D,"otherLayer"):_,[M,G]=await Promise.all([v.getAppForLayer(F,_),d.getAppForLayer(F,R)]),ee=qd.diffAppSections(M,G).filter(K=>K.items.length);return{app:F,a:_,b:R,sections:ks(ee.map(K=>({...K,items:K.items.map(({a:Z,b:ne,...le})=>le)})))}}let[h,b]=await Promise.all([v.listApps(),d.listApps()]),T=qd.buildLayerApps(h,b,v.config.company===d.config.company),k=T.apps.filter(F=>D.app?F.id===D.app:F.status!=="in-both").map(F=>({app:F.id,status:F.status,layers:F.layers.map(_=>({layer:_.key,status:_.status,a:m(_.lA),b:m(_.lB)}))}));return{counts:T.counts,total:T.total,apps:ks(k)}}}}Hd.exports={addOps:Jy}});var Jd=se((Tw,Yd)=>{"use strict";var Yt=require("vscode"),xe=require("fs"),_e=require("path"),{EpicorClient:Vo}=sr(),bn=zt(),St=Et(),{directiveToCanonicalText:Xy}=Lt(),{compareFunctionsData:Qy,compareBpmData:Zy}=ss(),{getCorpus:eb,search:tb}=ls(),{KineticMetaFXClient:nb}=Fr(),$s=bs(),tr=di(),dt=cr(),{ACTIONS:rb,permissionsOf:zd}=jo(),ob=Es(),{addOps:ib}=Vd(),zo=500,Kd=/^[A-Za-z0-9_\-. ]+$/,Ns=/^[^\s"\\]+$/;function He(t,e,{optional:n=!1}={}){let r=t[e];if(r==null||r===""){if(n)return;throw new Error(`Missing argument "${e}"`)}if(typeof r!="string")throw new Error(`Argument "${e}" must be a string`);return r.trim()}function Be(t,e){let n=He(t,e);if(!Ns.test(n))throw new Error(`"${e}" cannot contain spaces, quotes or backslashes`);return n}function sb(){return new Date().toISOString().replace(/[:.]/g,"-")}function Gd(t,e=["Thumbnail","SysRevID","SysRowID","BitFlag","RowMod"]){let n={};for(let[r,o]of Object.entries(t||{}))e.includes(r)||(n[r]=o);return n}function ab(t){let e=()=>t.getClient(),n=()=>t.getBpmClient();function r(){let d=t.profileRootNoPrompt(t.getActiveProfileName());if(!d)throw new Error("EFx storage location is not set in VS Code (EFx: Change Storage Location).");return d}let o=()=>_e.join(r(),"Libraries"),i=new Map;function s(d,...m){i.has(d.id)||i.set(d.id,_e.join(r(),"_backup",sb()));let h=_e.join(i.get(d.id),...m);return xe.mkdirSync(_e.dirname(h),{recursive:!0}),h}function a(d){let m=t.normalizeFsPath(d);return Yt.workspace.textDocuments.find(h=>h.uri&&t.normalizeFsPath(h.uri.fsPath)===m)}function c(d){let m=a(d);if(!m||!m.isDirty)return!1;let h="";try{h=xe.readFileSync(d,"utf-8")}catch{return!0}let b=T=>St.normalizeCode(t.stripGeneratedHeaderInfo(T).content);return b(m.getText())!==b(h)}let l="Open in VS Code with unsaved changes that differ from the file on disk \u2014 save or revert it first (pushing would overwrite one of the two).";function u(d,m,h){if(ob.changedSince(r(),d,m,h))throw new Error("Changed in Epicor since this file was pulled, so it wasn't pushed. Read the server copy, then pull again, or push with force: true to replace it")}async function p(d){let m=await e().getLibrary(d),h=m&&m.EfxLibrary&&m.EfxLibrary[0];if(!h)throw new Error(`Library ${d} not found on server`);return{ts:m,row:h}}async function y(d,m,h){let{ts:b,row:T}=await p(d);if(!T.Published){if(T.Frozen)throw new Error(`${d} is read-only (frozen) without being promoted. rebuild_library fixes that.`);return{value:await h(b),demoted:!1}}if(!m.allowDemote)throw new Error(`${d} was promoted while this was running. Nothing was changed, so try again.`);await e().demoteFromProduction(d);let k={demoted:!0,repromoted:!1},F=null;try{let _=await p(d);k.value=await h(_.ts)}catch(_){F=_}try{await e().promoteToProduction(d),k.repromoted=!0}catch(_){k.repromoteError=`FAILED to re-promote ${d}: ${_.message} \u2014 it is still demoted, promote it manually.`}if(t.treeProvider().invalidateCache(d),F)throw F.message+=k.repromoted?` (${d} was re-promoted)`:` (${k.repromoteError})`,F;return k}function A(d,m,h){return m.demoted?{...d,ok:d.ok!==!1&&m.repromoted,demoted:[h],repromoted:m.repromoted?[h]:[],...m.repromoteError?{warning:m.repromoteError}:{},summary:`${d.summary} (demoted + ${m.repromoted?"re-promoted":"NOT re-promoted"} ${h})`}:d}function C(d,m){let h=(d.EfxFunctionSignature||[]).filter(b=>b.FunctionID===m).sort((b,T)=>(b.Order||0)-(T.Order||0)).map(b=>({name:b.ArgumentName,type:b.DataType,optional:!!b.Optional,default:b.DefaultValue||"",direction:b.Response?"out":"in"}));return{inputs:h.filter(b=>b.direction==="in"),outputs:h.filter(b=>b.direction==="out")}}function B(d){let m=St.describeBody(d.Body);return m.unparsedFlow?{kind:"unreadable widget body"}:m.kind==="flow"?m.flow.onlyCustomCode?{kind:"widget flow (single custom-code widget)",code:m.flow.codeNodes[0].code,usings:m.usings}:{kind:St.bodyKindLabel(m),flow:Xy(m.xaml)||m.xaml}:{kind:"code",code:m.code,usings:m.usings}}function P(d,m){return typeof d=="object"&&d!==null?{line:d.Line!=null?d.Line+m:null,column:d.Column??null,severity:d.Severity??2,message:[d.Code,d.Message].filter(Boolean).join(": ")||String(d)}:{line:null,column:null,severity:2,message:String(d)}}function q(d,m){t.efxDiagnostics.set(Yt.Uri.file(d),m.map(h=>{let b=Math.max(0,(h.line??1)-1),T=Math.max(0,(h.column??1)-1);return new Yt.Diagnostic(new Yt.Range(b,T,b,T+1),h.message,h.severity===1?Yt.DiagnosticSeverity.Warning:Yt.DiagnosticSeverity.Error)}))}function E(d,m){return{directiveId:d.DirectiveID,source:m,method:d.BpMethodCode,type:bn.directiveTypeLabel(m,d.DirectiveType),name:d.Name,enabled:!!d.IsEnabled,group:d.DirectiveGroup||"",order:d.Order,hasCode:bn.extractBpmCode(d.Body).hasCustomCode}}function S(d){let m=String(d.source||"BO").toUpperCase();if(!bn.BPM_SOURCES.includes(m))throw new Error(`source must be one of ${bn.BPM_SOURCES.join(", ")}`);return m}function N(d,m){let h=r(),b=_e.resolve(h,d);if(!m.some(k=>b.startsWith(_e.join(h,k)+_e.sep)))throw new Error(`Path must be inside ${m.join(" or ")} under the profile folder`);return b}async function U(d,m){let h=t.getProfiles().find(k=>k.name===d);if(!h)throw new Error(`Profile "${d}" not found`);let b=await dt.preflight(h);if(b)throw new Error(b);let T=m||(h.companies||[])[0];if(!(h.companies||[]).includes(T))throw new Error(`Company "${T}" is not in profile "${d}"`);return new Vo(dt.clientConfig(h,T))}async function z(d){return Yt.window.showInputBox({prompt:d,password:!0,ignoreFocusOut:!0})}let f={};f.status={action:"read",quiet:!0,needsClient:!1,async run(d,m){let h=m.profile,b=await dt.getAuthState(h);return{activeProfile:h.name,activeCompany:t.getActiveCompany(),companies:h.companies||[],serverUrl:h.serverUrl,connected:!!e(),authType:dt.authTypeOf(h),authState:b.state,...b.account?{signedInAs:b.account}:{},...b.state==="login-required"?{hint:"Ask the user to run EFx: Sign In in VS Code. Claude can't sign in."}:{},permissions:zd(h),profileFolder:t.profileRootNoPrompt(h.name)}}},f.list_libraries={action:"read",async run(){let d=await e().getLibraryList();return{count:d.length,libraries:d.map(m=>Gd(m))}}},f.get_library={action:"read",async run(d){let m=Be(d,"library"),{ts:h,row:b}=await p(m),T=(h.EfxFunction||[]).map(k=>{let F={function:k.FunctionID,description:k.Description||"",implementation:St.bodyKindLabel(St.describeBody(k.Body)),private:!!k.Private,disabled:!!k.Disabled,invalid:!!k.Invalid,requireTransaction:!!k.RequireTransaction,singleRowMode:!!k.SingleRowMode,...C(h,k.FunctionID)};return d.includeCode&&Object.assign(F,B(k)),F});return{library:Gd(b),functions:T,references:{tables:(h.EfxRefTable||[]).map(k=>({table:k.TableID,updatable:!!k.Updatable})),services:(h.EfxRefService||[]).map(k=>k.ServiceID),assemblies:(h.EfxRefAssembly||[]).map(k=>k.Assembly),libraries:(h.EfxRefLibrary||[]).map(k=>({library:k.LibraryRef,mode:k.Mode}))}}}},f.get_function={action:"read",async run(d){let m=Be(d,"library"),h=Be(d,"function"),{ts:b}=await p(m),T=(b.EfxFunction||[]).find(k=>k.FunctionID===h);if(!T)throw new Error(`Function ${h} not found in ${m}`);return{library:m,function:h,description:T.Description||"",...C(b,h),...B(T),localFile:_e.join(o(),m,`${h}.cs`)}}},f.search_functions={action:"read",async run(d){let m=He(d,"query"),h=await eb(e(),!!d.refresh),b=tb(h,m,{regex:!!d.regex,caseSensitive:!!d.caseSensitive,word:!!d.word},d.library||null);return{total:b.total,shown:b.hits.length,indexedAt:new Date(h.loadedAt).toISOString(),hits:b.hits.map(T=>({library:T.fn.libraryId,function:T.fn.functionId,kind:T.kind,line:T.line,text:T.line>0?String(T.fn.lines[T.line-1]).trim().slice(0,240):T.fn.functionId}))}}},f.pull={action:"read",async run(d){let m=o(),h=d.overwrite?"overwrite":"keep",b,T,k;if(d.all){let _=await t.collectAllLibraryFiles();({files:b,skipped:T}=_),k=`all ${_.libCount} libraries`}else{let _=Be(d,"library");t.treeProvider().invalidateCache(_);let R=await e().getLibrary(_);if(!R||!R.EfxLibrary||!R.EfxLibrary[0])throw new Error(`Library ${_} not found on server`);t.pulledTablesets.set(_,R);let M=t.buildLibraryFiles(_,R,new Date().toISOString());if(b=M.files,T=M.skipped,Array.isArray(d.functions)&&d.functions.length){let G=new Set(d.functions),ee=new Set(b.map(K=>K.functionId));b=b.filter(K=>G.has(K.functionId));for(let K of G)ee.has(K)||T.push(`${_}.${K} (not found on server)`)}k=_}let F=await t.writePulledFiles(m,b,T,h);return{folder:m,written:F.written.map(_=>({library:_.libraryId,function:_.functionId,file:_e.join(m,_.libraryId,_.file),pushable:_.pushable})),skipped:F.skipped,summary:`pulled ${F.written.length} function(s) from ${k}${F.skipped.length?`, skipped ${F.skipped.length}`:""}`}}},f.list_bpm={action:"read",async run(d){let m=S(d),h=String(d.filter||"").toLowerCase(),b=n(),T=[];if(m==="BO"){let F=await b.getBpmServices(),_=M=>`${M.SystemCode}.${M.ServiceKind}.${M.ServiceName}`,R;if(d.service){if(R=F.filter(M=>_(M).toLowerCase()===String(d.service).toLowerCase()),!R.length)throw new Error(`Service "${d.service}" has no method directives (format: Erp.BO.SalesOrder)`)}else if(h)R=F.filter(M=>_(M).toLowerCase().includes(h)).slice(0,10);else return{source:m,services:F.map(_).sort(),note:"Pass service (e.g. Erp.BO.SalesOrder) or filter to list directives."};for(let M of R){let G=await b.getBpmMethodsByService(M.SystemCode,M.ServiceKind,M.ServiceName,"BO");T.push(...G.directives)}!d.service&&h||h&&(T=T.filter(M=>`${M.BpMethodCode} ${M.Name}`.toLowerCase().includes(h)))}else T=(await b.getBpmRowsBySource(m)).directives.filter(_=>!h||`${_.BpMethodCode} ${_.Name}`.toLowerCase().includes(h));let k=T.map(F=>E(F,m)).sort((F,_)=>F.method.localeCompare(_.method)||String(F.type).localeCompare(String(_.type))||(F.order||0)-(_.order||0));return{source:m,total:k.length,directives:k.slice(0,zo),truncated:k.length>zo}}},f.pull_directive={action:"read",async run(d){let m=S(d),h=He(d,"method"),b=He(d,"directiveId"),T=await n().getBpmMethod(m,h),k=(T&&T.BpDirective||[]).find(K=>K.DirectiveID===b);if(!k)throw new Error(`Directive ${b} not found on ${m} ${h}`);k.Source=m;let{code:F,hasCustomCode:_}=bn.extractBpmCode(k.Body);if(!_)throw new Error(`"${k.Name}" has no custom C# code \u2014 it uses widget actions only`);let R=r(),M=bn.directiveTypeLabel(m,k.DirectiveType),G=_e.join(R,"BPM",t.bpmMethodDirName(h),`${M}_${k.Name.replace(/[^a-zA-Z0-9_\-. ]/g,"_")}.cs`);if(c(G))throw new Error(l);if(xe.existsSync(G)&&!d.overwrite&&St.normalizeCode(t.stripGeneratedHeaderInfo(xe.readFileSync(G,"utf-8")).content)!==St.normalizeCode(F))return{ok:!1,file:G,summary:"local file differs from Epicor (unpushed edits?) \u2014 pass overwrite: true to replace it"};let{filePath:ee}=await t.writeDirectiveFile(k,F,R);return{file:ee,relative:_e.relative(R,ee),directive:E(k,m),summary:`pulled ${M} "${k.Name}"`}}},f.compare={action:"read",needs:d=>[d.profileA,d.profileB].map(m=>({action:"read",profile:m})),async run(d){let m=He(d,"profileA"),h=He(d,"profileB"),[b,T]=await Promise.all([U(m,d.companyA),U(h,d.companyB)]),k=d.kind||"functions";if(k==="bpm"){let{bpmData:R}=await Zy(b,T,m,h),M=[];for(let G of R.services)for(let ee of G.methods)for(let K of ee.dirs){if(K.status==="match")continue;let Z=K.a||K.b;M.push({source:G.source,service:`${G.systemCode}.${G.businessObject}`,method:ee.methodCode,name:Z.Name,type:K.typeLabel,status:K.status,changed:K.fields?Object.keys(K.fields).filter(ne=>K.fields[ne]&&K.fields[ne].same===!1):[]})}return{kind:k,counts:R.counts,total:R.total,warnings:R.warnings||[],differences:M.slice(0,zo),truncated:M.length>zo}}let F=await Qy(b,T,m,h),_=F.libraries.filter(R=>R.status!=="match"&&(!d.library||R.libID===d.library)).map(R=>({library:R.libID,status:R.status,libraryChanges:Object.keys(R.libDiff||{}).filter(M=>M!=="hasDiff"&&R.libDiff[M]&&R.libDiff[M].same===!1&&!R.libDiff[M].infoOnly),functions:R.fnDiffs.filter(M=>M.status!=="match").map(M=>{let G={function:M.fnID,status:M.status,changed:M.fields?Object.keys(M.fields).filter(ee=>ee!=="hasDiff"&&M.fields[ee].same===!1):[]};return d.library&&d.includeCode&&(G.codeA=M.fa?M.fa._code:null,G.codeB=M.fb?M.fb._code:null),G})}));return{kind:"functions",profileA:m,profileB:h,counts:F.meta.counts,total:F.meta.total,differences:_}}},f.push_functions={action:"push",needs:d=>d.force?[{action:"overwrite"}]:[],libraries:d=>(Array.isArray(d.functions)?d.functions:[]).map(m=>String(m&&m.library||"")),async run(d,m){let h=Array.isArray(d.functions)?d.functions:[];if(!h.length)throw new Error('"functions" must be a non-empty array of { library, function }');let b=[],T=[],k=new Map;for(let Z of h){let ne=String(Z.library||""),le=String(Z.function||"");if(!Ns.test(ne)||!Ns.test(le)){b.push({ok:!1,libraryId:ne,functionId:le,message:"Invalid library/function name",errors:["Invalid library/function name"],diagnostics:[]});continue}k.has(ne)||k.set(ne,[]),k.get(ne).includes(le)||k.get(ne).push(le)}let F=(Z,ne,le,he={})=>b.push({ok:!1,libraryId:Z,functionId:ne,message:le,errors:[le],diagnostics:[],...he}),_=(Z,ne)=>({libraryId:Z,func:{FunctionID:ne}}),R=[],M=[],G=async(Z,ne,le)=>{let he=[],ge=[];for(let fe of ne){let ut=_e.join(o(),Z,`${fe}.cs`);if(!xe.existsSync(ut)){F(Z,fe,`Local file not found: ${ut} \u2014 pull it first`);continue}if(c(ut)){F(Z,fe,l);continue}let Ce=(le.EfxFunction||[]).find(st=>st.FunctionID===fe);if(!Ce){F(Z,fe,`Function ${fe} not found on server`);continue}let ye=St.describeBody(Ce.Body);if(ye.unparsedFlow){F(Z,fe,"Widget body this extension can't read \u2014 refusing to overwrite it");continue}if(!d.force){let st=t.stripGeneratedHeaderInfo(xe.readFileSync(ut,"utf-8")).content,Xt=ye.kind==="flow"?ye.flow.codeNodes.length===1?ye.flow.codeNodes[0].code:null:ye.code;try{Xt!==null&&u(ut,st,Xt)}catch(xn){F(Z,fe,xn.message);continue}}ye.kind==="flow"?xe.writeFileSync(s(m,Z,`${fe}.body`),String(Ce.Body||""),"utf-8"):xe.writeFileSync(s(m,Z,`${fe}.cs`),Vo.extractCode(Ce.Body).code||"","utf-8"),(ye.kind==="flow"?ge:he).push({functionId:fe,filePath:ut,fnRow:Ce})}let Jt=async fe=>b.push(await t.pushFunctionCommand(_(Z,fe.functionId)));if(he.length===1)await Jt(he[0]);else if(he.length>1){let fe=he.map(Ce=>{let ye=t.stripGeneratedHeaderInfo(xe.readFileSync(Ce.filePath,"utf-8"));return{...Ce,code:ye.content,headerOffset:ye.lineOffset,usings:Vo.extractCode(Ce.fnRow.Body).usings}}),ut;try{ut=await e().applyFunctionsViaWrapper(Z,fe.map(Ce=>({functionId:Ce.functionId,code:Ce.code,usings:Ce.usings})),le)}catch(Ce){for(let ye of fe)F(Z,ye.functionId,`Batch save failed: ${Ce.message}`);return}if(ut.oldWrapper){T.push(`${Z}: server has the old single-function Utilities wrapper \u2014 pushed one at a time.`);for(let Ce of fe)await Jt(Ce)}else if(ut.saved){let Ce=await e().getLibrary(Z);for(let ye of fe){let st=(Ce.EfxFunction||[]).find(xn=>xn.FunctionID===ye.functionId),Xt=st?Vo.extractCode(st.Body).code:null;if(Xt===null||St.normalizeCode(Xt)!==St.normalizeCode(ye.code))F(Z,ye.functionId,"Verification failed: wrapper reported success but server code does not match the file");else{t.efxDiagnostics.set(Yt.Uri.file(ye.filePath),[]);let xn=t.pulledTablesets.get(Z),Ws=xn&&(xn.EfxFunction||[]).find(gu=>gu.FunctionID===ye.functionId);Ws&&st&&(Ws.Body=st.Body),t.recordBase(ye.filePath,ye.code),b.push({ok:!0,libraryId:Z,functionId:ye.functionId,message:`Verified save of ${Z}.${ye.functionId} (batch of ${fe.length})`,errors:[],diagnostics:[]})}}t.treeProvider().invalidateCache(Z),t.clearSearchCache()}else for(let Ce of fe){let ye=ut.perFunction[Ce.functionId]||{errors:[],diagnostics:[]},st=(ye.diagnostics||[]).map(Xt=>P(Xt,Ce.headerOffset));st.length&&q(Ce.filePath,st),b.push({ok:!1,libraryId:Z,functionId:Ce.functionId,message:ye.errors&&ye.errors.length?`Compile failed \u2014 nothing in this batch of ${fe.length} was saved`:`Batch of ${fe.length} failed because another function in it has errors \u2014 nothing was saved`,errors:ye.errors||[],diagnostics:st})}}for(let fe of ge)await Jt(fe)};for(let[Z,ne]of k)try{let le=await y(Z,m,he=>G(Z,ne,he));le.demoted&&R.push(Z),le.repromoted&&M.push(Z),le.repromoteError&&T.push(le.repromoteError)}catch(le){for(let he of ne)b.some(ge=>ge.libraryId===Z&&ge.functionId===he)||F(Z,he,le.message)}let ee=b.filter(Z=>Z.ok).length,K=R.filter(Z=>!M.includes(Z));return{ok:ee===b.length&&K.length===0,results:b,demoted:R,repromoted:M,notes:T,backupFolder:i.get(m.id)||null,summary:`pushed ${ee} of ${b.length} function(s)${ee<b.length?` (${b.length-ee} failed)`:""}`+(R.length?`; demoted + ${K.length?`re-promoted ${M.join(", ")||"none"}, NOT re-promoted ${K.join(", ")}`:`re-promoted ${R.join(", ")}`}`:"")}}},f.push_directives={action:"push",needs:d=>d.force?[{action:"overwrite"}]:[],async run(d,m){let h=Array.isArray(d.files)?d.files:[];if(!h.length)throw new Error('"files" must be a non-empty array of paths relative to the profile folder (as returned by pull_directive)');let b=[];for(let k of h){let F={file:k,ok:!1};try{let _=N(String(k),["BPM",_e.join("Widgets","BPM")]);if(!xe.existsSync(_))throw new Error("File not found \u2014 pull the directive first");if(c(_))throw new Error(l);let R=await t.resolveMapping(_);if(!R||!R.isBpm)throw new Error("Not a pulled BPM directive file");let M=R.source||"BO",G=await n().getBpmMethod(M,R.bpmMethodCode),ee=(G&&G.BpDirective||[]).find(K=>K.DirectiveID===R.directiveId);if(!ee)throw new Error(`Directive ${R.directiveId} not found on ${R.bpmMethodCode}`);if(!d.force&&!R.isWidgetCode&&u(_,t.stripGeneratedHeaderInfo(xe.readFileSync(_,"utf-8")).content,bn.extractBpmCode(ee.Body).code),xe.writeFileSync(s(m,"BPM",t.bpmMethodDirName(R.bpmMethodCode),`${R.directiveId}.body.xml`),String(ee.Body||""),"utf-8"),R.isWidgetCode){let K=await t.pushWidgetCodeFile(_,R);if(!K||!K.ok)throw new Error(K&&K.message||"Widget push failed")}else await t.corePushDirective(_,R);if(M==="BO"){let K=R.bpmMethodCode.split(".");K.length>=3&&t.bpmTreeProvider().invalidateService(K[0].toUpperCase(),K[1],K[2])}else t.bpmTreeProvider().invalidateSource(M);F.ok=!0,F.message=`Pushed ${ee.Name} (${M} ${R.bpmMethodCode})`}catch(_){F.message=_.message}b.push(F)}let T=b.filter(k=>k.ok).length;return{ok:T===b.length,results:b,backupFolder:i.get(m.id)||null,summary:`pushed ${T} of ${b.length} directive(s)`}}},f.new_function={action:"create",libraries:d=>[String(d.library||"")],async run(d,m){let h=Be(d,"library"),b=Be(d,"function"),T=w(d.signatures),k=await y(h,m,async _=>{if((_.EfxFunction||[]).some(R=>R.FunctionID===b))throw new Error(`${h}.${b} already exists`);return t.coreCreateFunction(h,b,d.description||"",T)}),F=k.value;return A({ok:F.signaturesSaved,diagnostics:F.diagnostics,signaturesSaved:F.signaturesSaved,signatureError:F.signatureError,summary:`created ${h}.${b}${F.signaturesSaved?"":" (signatures failed)"}`},k,h)}};function w(d){if(d===void 0)return[];if(!Array.isArray(d))throw new Error('"signatures" must be an array');let m=0,h=0;return d.map(b=>{if(!b||!b.name||!b.type)throw new Error("Each signature needs name and type");let T=b.direction==="out";return{ArgumentName:String(b.name),DataType:String(b.type),Response:T,Order:T?h++:m++,...b.optional!==void 0?{Optional:!!b.optional}:{},...b.default!==void 0?{DefaultValue:String(b.default)}:{}}})}f.delete_function={action:"delete",libraries:d=>[String(d.library||"")],async run(d,m){let h=Be(d,"library"),b=Be(d,"function"),T=await y(h,m,async _=>{let R=(_.EfxFunction||[]).find(M=>M.FunctionID===b);if(!R)throw new Error(`${h}.${b} not found`);xe.writeFileSync(s(m,h,`${b}.body`),String(R.Body||""),"utf-8"),xe.writeFileSync(s(m,h,`${b}.signatures.json`),JSON.stringify(C(_,b),null,2),"utf-8"),await t.coreDeleteFunction(h,b)}),k=_e.join(o(),h,`${b}.cs`),F="none";if(xe.existsSync(k)){let _=a(k);if(_&&_.isDirty)F=`kept, it has unsaved changes in VS Code: ${k}`;else try{xe.renameSync(k,s(m,h,`${b}.cs`)),F="moved to backupFolder"}catch(R){F=`still there (${R.message}): ${k}`}}return A({backupFolder:i.get(m.id),localFile:F,summary:`deleted ${h}.${b}`},T,h)}},f.new_library={action:"create",async run(d){let m=Be(d,"library");if((await e().getLibraryList()).some(T=>T.LibraryID===m))throw new Error(`Library ${m} already exists`);return{diagnostics:await t.coreCreateLibrary(m,d.description||""),summary:`created library ${m}`}}},f.add_reference={action:"push",libraries:d=>[String(d.library||"")],async run(d,m){let h=Be(d,"library"),b=He(d,"kind"),T=Be(d,"value"),k=await y(h,m,()=>t.coreAddReference(h,b,T,{updatable:!!d.updatable,mode:d.mode}));return A({diagnostics:k.value,summary:`added ${b} reference ${T} to ${h}`},k,h)}},f.set_table_updatable={action:"push",libraries:d=>[String(d.library||"")],async run(d,m){let h=Be(d,"library"),b=Be(d,"table");if(typeof d.updatable!="boolean")throw new Error('"updatable" must be true or false');let T=await y(h,m,()=>t.coreSetTableUpdatable(h,b,d.updatable));return A({summary:`${b} in ${h} set to ${d.updatable?"updatable":"read-only"}`},T,h)}},f.save_signatures={action:"push",libraries:d=>[String(d.library||"")],async run(d,m){let h=Be(d,"library"),b=Be(d,"function"),T=w(d.signatures||[]),k=await y(h,m,async _=>{if(!(_.EfxFunction||[]).some(R=>R.FunctionID===b))throw new Error(`${h}.${b} not found`);xe.writeFileSync(s(m,h,`${b}.signatures.json`),JSON.stringify(C(_,b),null,2),"utf-8"),await e().saveSignatures(h,b,T)});t.treeProvider().invalidateCache(h);let F=await e().getLibrary(h);return A({signatures:C(F,b),backupFolder:i.get(m.id),summary:`saved signatures for ${h}.${b}`},k,h)}},f.regenerate_library={action:"push",async run(d){let m=Be(d,"library"),b=(await e().regenerateLibrary(m)).errors||[];return{ok:b.length===0,errors:b.length?t.formatBOUpdErrors(b).split(`

`):[],summary:b.length?`${m} has ${b.length} validation error(s)`:`${m} validated with no errors`}}},f.execute_function={action:"execute",async run(d,m){let h=Be(d,"library"),b=Be(d,"function"),T=d.company||t.getActiveCompany();if(!(m.profile.companies||[]).includes(T))throw new Error(`Company "${T}" is not in profile "${m.profile.name}"`);let F=(await e().getLibraryList()).find(ee=>ee.LibraryID===h);if(!F)throw new Error(`Library ${h} not found`);let _=!F.Published,R=await e().executeFunction(h,b,d.params||{},T,_),M=R,G=JSON.stringify(R);return G&&G.length>2e5&&(M={truncated:!0,preview:G.slice(0,2e5)}),{company:T,staging:_,response:M,summary:`executed ${h}.${b} in ${T}`}}},f.switch_profile={action:"read",on:d=>d.profile,needsClient:!1,async run(d,m){let h=He(d,"profile"),b=t.getProfiles().find(T=>T.name===h);if(!b)throw new Error(`Profile "${h}" not found`);if(await t.activateProfile(h),t.getActiveProfileName()!==h||!e())throw new Error(`Could not activate "${h}" (no stored password?)`);return d.company&&await t.applyActiveCompany(String(d.company)),{activeProfile:h,activeCompany:t.getActiveCompany(),permissions:zd(b),summary:`switched to ${h} / ${t.getActiveCompany()}`}}},f.switch_company={action:"read",async run(d,m){let h=He(d,"company");if(!(m.profile.companies||[]).includes(h))throw new Error(`Company "${h}" is not in profile "${m.profile.name}"`);if(await t.applyActiveCompany(h),t.getActiveCompany()!==h)throw new Error(`Could not switch to ${h}`);return{activeCompany:h,summary:`switched company to ${h}`}}};function x(d,m){if("claudeAccess"in d||"permissions"in d)throw new Error("Permissions can only be changed in VS Code (EFx: Manage Profiles)");let h={...m};if(d.serverUrl!==void 0&&m.serverUrl&&String(d.serverUrl).replace(/\/+$/,"")!==m.serverUrl)throw new Error("The server URL can only be changed in VS Code (EFx: Manage Profiles)");if(d.serverUrl!==void 0){if(!/^https?:\/\/\S+$/.test(String(d.serverUrl)))throw new Error("serverUrl must start with http:// or https://");h.serverUrl=String(d.serverUrl).replace(/\/+$/,"")}if(d.username!==void 0&&(h.username=String(d.username)),d.companies!==void 0){if(!Array.isArray(d.companies)||!d.companies.length)throw new Error("companies must be a non-empty array");h.companies=d.companies.map(String)}if(d.allCompaniesId!==void 0){if(h.allCompaniesId=String(d.allCompaniesId).trim(),/[\s,]/.test(h.allCompaniesId))throw new Error("allCompaniesId is one ID, no spaces or commas");h.allCompaniesId||delete h.allCompaniesId}if(d.autoPush!==void 0&&(h.autoPush=!!d.autoPush),d.autoClean!==void 0&&(h.autoClean=!!d.autoClean),d.authType!==void 0){if(!["basic","entra"].includes(d.authType))throw new Error('authType must be "basic" or "entra"');h.authType=d.authType}for(let b of["clientId","tenantId","scope"])d[b]!==void 0&&(h[b]=String(d[b]).trim());if(dt.authTypeOf(h)==="entra"){let b=dt.entraFieldProblem(h);if(b)throw new Error(`Entra profile: ${b}`)}else delete h.clientId,delete h.tenantId,delete h.scope;return h}f.create_profile={action:"profiles",needsClient:!1,async run(d){let m=He(d,"name");if(!Kd.test(m))throw new Error("Profile name: letters, numbers, space, dash, dot, underscore");let h=t.getProfiles();if(h.some(_=>_.name===m))throw new Error(`Profile "${m}" already exists`);let b=x(d,{name:m,serverUrl:"",username:"",companies:[],autoPush:!1,autoClean:!1,permissions:Object.fromEntries(rb.map(_=>[_.key,"disallow"]))});if(!b.serverUrl||!b.username||!b.companies.length)throw new Error("serverUrl, username and companies are required");let T=dt.authTypeOf(b)==="entra",k=null;if(!T&&(k=await z(`Claude is creating EFx profile "${m}" (${b.serverUrl}, user ${b.username}). Enter the Epicor password \u2014 it goes to VS Code SecretStorage, never to Claude.`),!k))return{ok:!1,summary:"cancelled \u2014 no password entered, profile not created"};let F=await z(`API key for EFx profile "${m}" (leave blank for none) \u2014 it goes to VS Code SecretStorage, never to Claude.`);return k&&await t.context.secrets.store(t.profileSecretKey(m,"password"),k),await t.context.secrets.store(t.profileSecretKey(m,"apiKey"),F||""),h.push(b),await t.setProfiles(h),{profile:{...b},summary:T?`created Entra profile ${m} \u2014 the user signs in with EFx: Sign In, and sets its permissions in VS Code`:`created profile ${m} The user sets its permissions in VS Code`}}},f.update_profile={action:"profiles",on:d=>d.name,needsClient:!1,async run(d){let m=He(d,"name"),h=t.getProfiles(),b=h.findIndex(K=>K.name===m);if(b<0)throw new Error(`Profile "${m}" not found`);let T=x(d,h[b]),k=d.newName!==void 0?String(d.newName).trim():m;if(k!==m){if(!Kd.test(k))throw new Error("newName: letters, numbers, space, dash, dot, underscore");if(h.some(K=>K.name===k))throw new Error(`Profile "${k}" already exists`);for(let K of["password","apiKey"]){let Z=await t.context.secrets.get(t.profileSecretKey(m,K));Z&&await t.context.secrets.store(t.profileSecretKey(k,K),Z),await t.context.secrets.delete(t.profileSecretKey(m,K))}T.name=k}let F=t.profileSecretKey(T.name,"password");dt.authTypeOf(T)==="entra"&&await t.context.secrets.delete(F);let _=dt.authTypeOf(T)==="basic"&&!await t.context.secrets.get(F),R=t.getActiveProfileName()===m;h[b]=T,await t.setProfiles(h),R&&(k!==m&&await t.setActiveProfileName(k),await t.activateProfile(k));let{claudeAccess:M,permissions:G,...ee}=T;return{profile:ee,summary:`updated profile ${k}`+(_?" \u2014 Basic auth has no password stored yet; use set_profile_secret":"")}}},f.delete_profile={action:"profiles",on:d=>d.name,needsClient:!1,async run(d){let m=He(d,"name");if(t.getActiveProfileName()===m)throw new Error("Can't delete the active profile \u2014 switch_profile to another one first.");let h=t.getProfiles();if(!h.some(b=>b.name===m))throw new Error(`Profile "${m}" not found`);return await t.setProfiles(h.filter(b=>b.name!==m)),await t.context.secrets.delete(t.profileSecretKey(m,"password")),await t.context.secrets.delete(t.profileSecretKey(m,"apiKey")),{summary:`deleted profile ${m}`}}},f.set_profile_secret={action:"profiles",on:d=>d.name,needsClient:!1,async run(d){let m=He(d,"name"),h=d.kind==="apiKey"?"apiKey":"password",b=t.getProfiles().find(k=>k.name===m);if(!b)throw new Error(`Profile "${m}" not found`);if(h==="password"&&dt.authTypeOf(b)==="entra")throw new Error(`"${m}" uses Entra sign-in and has no password. Only kind "apiKey" can be set; the user signs in with EFx: Sign In.`);let T=await z(`Claude asked to set the ${h==="apiKey"?"API key":"password"} for EFx profile "${m}". Type it here \u2014 it never goes to Claude.`);return T===void 0||h==="password"&&!T?{ok:!1,summary:"cancelled \u2014 nothing changed"}:(await t.context.secrets.store(t.profileSecretKey(m,h),T),t.getActiveProfileName()===m&&await t.activateProfile(m),{summary:`${h} updated for ${m}`})}};let I=/^(?!\.{1,2}$)[A-Za-z0-9_.\-]+$/;function L(d,m){let h=He(d,m);if(!I.test(h))throw new Error(`"${m}" may only contain letters, digits, _ . -`);return h}function O(d,m,h,b,T){if(d[m]===void 0||d[m]===null)return T;let k=Number(d[m]);if(!Number.isInteger(k)||k<h||k>b)throw new Error(`"${m}" must be an integer from ${h} to ${b}`);return k}let V=(d,m)=>_e.join(r(),"KineticLayers",d,`${m}.json`),j=d=>_e.relative(r(),d);async function W(){let d=t.getActiveProfileName(),m=t.getProfiles().find(b=>b.name===d);if(!m)throw new Error(`Profile "${d}" not found`);let h=await dt.preflight(m);if(h)throw new Error(h);return dt.clientConfig(m,t.getActiveCompany())}let H=async()=>new nb(await W()),X=async(d,m,h)=>$s.findLayerRow(await d.getLayers(m),h);f.list_layers={action:"read",async run(d){if(!d.app){let b=(await(await H()).listApps()).map(T=>({app:T.Id,subType:T.SubType,layers:(T.Layers||[]).filter(k=>k.TypeCode==="KNTCCustLayer"&&!k.SystemFlag).map(k=>k.LayerName).filter(Boolean)})).filter(T=>T.layers.length);return{count:b.length,apps:b}}let m=L(d,"app"),h=await(await H()).getLayers(m);return{app:m,count:h.length,layers:h.map(b=>({layer:b.LayerName||b.LayerDescription,typeCode:b.TypeCode,company:b.Company,wip:!!b.WIP,hasDraft:!!b.HasDraftContent,changedOn:b.ChangedOn,lastUpdatedBy:b.LastUpdatedBy}))}}},f.get_layer={action:"read",async run(d){let m=L(d,"app"),h=L(d,"layer"),b=await H(),T=await X(b,m,h);if(!T)throw new Error(`Layer ${h} not found on ${m} \u2014 list_layers shows what exists`);let k=await b.getApplicationInfo(m).catch(()=>null),F=$s.toLayerFile(await b.getAppForLayer(m,h),{app:m,layer:h,subType:k&&k.SubType,serverChangedOn:T.ChangedOn}),_=V(m,h),R=F.content,M={components:(R.layout.components||[]).length,events:R.events.length,dataviews:R.dataviews.length,pages:R.pages.length};if(xe.existsSync(_)&&!d.overwrite){let G=JSON.parse(xe.readFileSync(_,"utf-8"));if(JSON.stringify(G.content)!==JSON.stringify(R))return{summary:`kept local ${j(_)} \u2014 it differs from the server; pass overwrite to replace it`,file:j(_),kept:!0,...M}}return xe.mkdirSync(_e.dirname(_),{recursive:!0}),xe.writeFileSync(_,JSON.stringify(F,null,2),"utf-8"),{summary:`pulled ${m} / ${h}`,file:j(_),subType:F.subType,changedOn:T.ChangedOn,...M}}},f.save_layer={action:"layers",needs:d=>d.force?[{action:"overwrite"}]:[],async run(d,m){let h=L(d,"app"),b=L(d,"layer"),T=V(h,b);if(!xe.existsSync(T))throw new Error(`No local ${j(T)} \u2014 get_layer first`);let k=JSON.parse(xe.readFileSync(T,"utf-8"));if(k.app!==h||k.layer!==b)throw new Error(`${j(T)} is for ${k.app} / ${k.layer}, not ${h} / ${b}`);let F=await H(),_=await X(F,h,b);if(!_)throw new Error(`Layer ${b} not found on ${h}`);if(!d.force&&k.serverChangedOn&&_.ChangedOn&&k.serverChangedOn!==_.ChangedOn)throw new Error(`${b} changed on the server since it was pulled (${k.serverChangedOn} \u2192 ${_.ChangedOn}). get_layer again, or pass force.`);let R=$s.toSaveRequest(k,_),M=await F.getAppForLayer(h,b);xe.writeFileSync(s(m,"KineticLayers",h,`${b}.json`),JSON.stringify(M,null,2),"utf-8"),await F.saveAppRequest(R);let G=await X(F,h,b);return k.serverChangedOn=G&&G.ChangedOn||k.serverChangedOn,xe.writeFileSync(T,JSON.stringify(k,null,2),"utf-8"),{summary:`saved ${h} / ${b} as a draft`,changedOn:k.serverChangedOn}}};let Y=!1;function D(){Y||(t.context.subscriptions.push({dispose:()=>{tr.closeBrowser()}}),Y=!0);let d=String(t.getActiveProfileName()).replace(/[^A-Za-z0-9_.-]/g,"_");return _e.join(t.context.globalStorageUri.fsPath,"kinetic-preview",d)}f.preview_layer={action:"read",needsClient:!1,async run(d){let m=L(d,"app"),h=L(d,"layer"),b=d.site?L(d,"site"):void 0,T=O(d,"width",600,2560,1440),k=O(d,"height",400,1600,900),F=await W(),_=await tr.capturePreview({cfg:F,app:m,layer:h,company:F.company,site:b,userDataDir:D(),outFile:_e.join(r(),"_claude","previews",`${m}__${h}.png`),width:T,height:k});return{summary:`preview of ${m} / ${h}${_.settled?"":" (page hadn't settled)"}`,..._}}};let $=/^[0-9a-f-]{36}$/i,v=new Set(["click","dblclick","type","key","scroll","reload","wait"]);return f.live_open={action:"read",needsClient:!1,async run(d){let m=L(d,"app"),h=L(d,"layer"),b=d.site?L(d,"site"):void 0,T=O(d,"width",600,2560,1280),k=O(d,"height",400,1600,760),F=await W(),_=await tr.liveOpen({cfg:F,app:m,layer:h,company:F.company,site:b,userDataDir:D(),width:T,height:k});return{summary:`live preview of ${m} / ${h}`,app:m,layer:h,..._}}},f.live_input={action:"read",quiet:!0,needsClient:!1,async run(d){let m=He(d,"viewId");if(!$.test(m))throw new Error("Bad viewId");let h=d.actions===void 0?[]:d.actions;if(!Array.isArray(h)||h.length>50||h.some(b=>!b||!v.has(b.type)))throw new Error(`actions must be an array (max 50) of ${[...v].join("/")}`);return tr.liveInput(m,h)}},f.live_close={action:"read",quiet:!0,needsClient:!1,async run(d){let m=He(d,"viewId");return{closed:tr.liveClose(m)}}},f.open_preview={action:"read",needsClient:!1,async run(d){let m=L(d,"app"),h=L(d,"layer"),b=d.site?L(d,"site"):void 0,T=await W(),k=await tr.openPreviewWindow({cfg:T,app:m,layer:h,company:T.company,site:b,userDataDir:D()});return{summary:`opened ${m} / ${h} in a preview window \u2014 reload it (Cmd+R) after save_layer`,...k}}},f.promote_library={action:"promote",async run(d){let m=Be(d,"library");return await e().promoteToProduction(m),await t.treeProvider().refresh(),{summary:`promoted ${m}`}}},f.demote_library={action:"promote",async run(d){let m=Be(d,"library");return await e().demoteFromProduction(m),await t.treeProvider().refresh(),{summary:`demoted ${m}`}}},ib(f,{api:t,client:e,bpm:n,efxDir:o,profileRoot:r,backupPath:s,backupFolder:d=>i.get(d.id)||null,str:He,idArg:Be,segArg:L,intArg:O,bpmSourceArg:S,resolveInRoot:N,relToRoot:j,dirtyConflict:c,DIRTY_MSG:l,refuseIfChanged:u,withEditableLibrary:y,withDemoteInfo:A,makeProfileClient:U,metafx:H}),f}Yd.exports={buildOps:ab}});var cb=exports&&exports.__createBinding||(Object.create?(function(t,e,n,r){r===void 0&&(r=n);var o=Object.getOwnPropertyDescriptor(e,n);(!o||("get"in o?!e.__esModule:o.writable||o.configurable))&&(o={enumerable:!0,get:function(){return e[n]}}),Object.defineProperty(t,r,o)}):(function(t,e,n,r){r===void 0&&(r=n),t[r]=e[n]})),lb=exports&&exports.__setModuleDefault||(Object.create?(function(t,e){Object.defineProperty(t,"default",{enumerable:!0,value:e})}):function(t,e){t.default=e}),Rs=exports&&exports.__importStar||(function(){var t=function(e){return t=Object.getOwnPropertyNames||function(n){var r=[];for(var o in n)Object.prototype.hasOwnProperty.call(n,o)&&(r[r.length]=o);return r},t(e)};return function(e){if(e&&e.__esModule)return e;var n={};if(e!=null)for(var r=t(e),o=0;o<r.length;o++)r[o]!=="default"&&cb(n,e,r[o]);return lb(n,e),n}})();Object.defineProperty(exports,"__esModule",{value:!0});exports.activate=Ab;exports.deactivate=jb;var g=Rs(require("vscode")),Ee=Rs(require("path")),De=Rs(require("fs")),Mt=sr(),Ye=cr(),db=jc(),ub=Wc(),Pe=zt(),Bs=bl(),{openBpmWidgetPanel:pb,createBpmHost:fb,typeLabelOf:mb}=Dl(),{openEfxWidgetPanel:Xd,createEfxHost:au}=kl(),{pushNodeCode:cu}=Bo(),mt=Et(),Qd=es(),hb=Fr(),{ComparePanel:gb}=ss(),{openFunctionSearch:Zd,clearSearchCache:Pr}=ls(),{ClaudeBridge:yb}=hs(),{ProfilePanel:bb}=yd(),wb=Jd(),rr=new Map,Ve=new Map,_s=new Set,Q=null,ve=null,lu=null,ce,At,Qo=null,Zo=null,Ls=null;function we(t){return String(t||"").toLowerCase()}function Ms(t){return JSON.stringify(String(t))}function vn(t,e,n,r){let o=0,i=!1,s=!1;for(let a=e;a<t.length;a++){let c=t[a];if(i){s?s=!1:c==="\\"?s=!0:c==='"'&&(i=!1);continue}if(c==='"'){i=!0;continue}if(c===n)o++;else if(c===r&&(o--,o===0))return a}return-1}function vb(t,e,n){let o=t.indexOf('"EfxFunction"');if(o<0)throw new Error("EfxFunction array not found in raw tableset");let i=t.indexOf("[",o);if(i<0)throw new Error("EfxFunction array start not found in raw tableset");let s=vn(t,i,"[","]");if(s<0)throw new Error("EfxFunction array end not found in raw tableset");let a='"LibraryID":'+Ms(e),c='"FunctionID":'+Ms(n),l=i+1;for(;l<s;){let u=t.indexOf("{",l);if(u<0||u>s)break;let p=vn(t,u,"{","}");if(p<0||p>s)throw new Error("Malformed EfxFunction row object in raw tableset");let y=t.slice(u,p+1);if(y.includes(a)&&y.includes(c))return{start:u,end:p+1,row:y};l=p+1}throw new Error(`EfxFunction row not found in raw tableset for ${e}.${n}`)}function Us(t,e,n){let r='"'+e+'":',o=t.indexOf(r);if(o<0)throw new Error(`${e} property not found in target EfxFunction row`);let i=o+r.length;for(;/\s/.test(t[i]||"");)i++;if(t[i]!=='"')throw new Error(`${e} is not a JSON string in target EfxFunction row`);let s=i+1,a=!1;for(;s<t.length;s++){let c=t[s];if(a){a=!1;continue}if(c==="\\"){a=!0;continue}if(c==='"')break}if(s>=t.length)throw new Error(`${e} string did not terminate in target EfxFunction row`);return t.slice(0,i)+n+t.slice(s+1)}function Eb(t,e,n){let r=vb(t,e,n),o=Us(r.row,"RowMod",JSON.stringify("D"));if(o===r.row)throw new Error(`Target EfxFunction row did not change for ${e}.${n}`);let i=t.slice(0,r.start)+o+t.slice(r.end);return JSON.parse(i),i}function du(t,e,n){let r=`"${e}":[`,o=t.indexOf(r);if(o===-1)throw new Error(`Array "${e}" not found in raw tableset`);let i=t.indexOf("[",o),s=vn(t,i,"[","]");if(s<0)throw new Error(`Could not find end of "${e}" array`);let c=t.substring(i+1,s).trim().length>0?",":"";return t.substring(0,s)+c+n+t.substring(s)}function xb(t,e){let r=t.indexOf('"EfxRefTable"');if(r<0)throw new Error("EfxRefTable array not found in raw tableset");let o=t.indexOf("[",r);if(o<0)throw new Error("EfxRefTable array start not found in raw tableset");let i=vn(t,o,"[","]");if(i<0)throw new Error("EfxRefTable array end not found in raw tableset");let s='"TableID":'+Ms(e),a=o+1;for(;a<i;){let c=t.indexOf("{",a);if(c<0||c>i)break;let l=vn(t,c,"{","}");if(l<0||l>i)throw new Error("Malformed EfxRefTable row object in raw tableset");let u=t.slice(c,l+1);if(u.includes(s))return{start:c,end:l+1,row:u};a=l+1}throw new Error(`EfxRefTable row not found in raw tableset for ${e}`)}function Db(t,e){let n=t.indexOf('"EfxLibrary":[');if(n<0)throw new Error("EfxLibrary array not found in raw tableset");let r=t.indexOf("[",n),o=t.indexOf("{",r);if(o<0)throw new Error("No EfxLibrary row found in raw tableset");let i=vn(t,o,"{","}"),s=t.slice(o,i+1),a=Us(s,"RowMod",JSON.stringify(e));return t.slice(0,o)+a+t.slice(i+1)}function Cb(t,e,n){let r='"'+e+'":',o=t.indexOf(r);if(o<0)throw new Error(`${e} not found in object`);let i=o+r.length;for(;/\s/.test(t[i]||"");)i++;let s=t.startsWith("true",i),a=t.startsWith("false",i);if(!s&&!a)throw new Error(`${e} is not a boolean in object`);let c=i+(s?4:5);return t.slice(0,i)+String(n)+t.slice(c)}function Sb(t,e,n){let r=xb(t,e),o=Cb(r.row,"Updatable",n);o=Us(o,"RowMod",JSON.stringify("U"));let i=t.slice(0,r.start)+o+t.slice(r.end);return i=Db(i,"U"),JSON.parse(i),i}function uu(t){return(t||[]).some(e=>typeof e=="object"?(e.Severity??2)>=2:/\berror\b/i.test(String(e)))}function Rr(t){return(t||[]).map(e=>typeof e=="object"?e.ErrorText||e.Message||JSON.stringify(e):String(e))}async function eu(t,e,n,r=[]){let o=await Q.getLibraryRaw(t),i=JSON.stringify({Code:`// New function\r
`,Usings:""}),s=JSON.stringify({LibraryID:t,FunctionID:e,Description:n||null,Kind:2,RequireTransaction:!1,SingleRowMode:!1,Private:!1,Disabled:!1,Invalid:!1,Thumbnail:null,Body:i,Notes:null,SysRevID:0,SysRowID:"00000000-0000-0000-0000-000000000000",BitFlag:0,RowMod:"A"});o=du(o,"EfxFunction",s);let a=await Q.applyChangesRaw(o),c=Rr(a.diagnostics),l=r.length===0,u=null;if(r.length>0)for(let p=0;p<4&&!l;p++){p>0&&await new Promise(y=>setTimeout(y,800*p));try{await Q.saveSignatures(t,e,r),l=!0}catch(y){u=y.message}}return ce.invalidateCache(t),await ce.refresh(),{diagnostics:c,signaturesSaved:l,signatureError:u}}async function tu(t,e){let n=await Q.getLibrary(t),r=n&&n.EfxLibrary&&n.EfxLibrary[0];if(!r)throw new Error(`Library ${t} not found on server`);if(r.Frozen===!0)throw new Error(r.Published?`${t} is promoted to production \u2014 demote it first (right-click the library \u2192 Demote from Production).`:`${t} is locked/frozen in Epicor. Unfreeze it before deleting functions.`);let o=await Q.getLibraryRaw(t),i=Eb(o,t,e),s=await Q.applyChangesRaw(i);if(uu(s.diagnostics))throw new Error(`Server rejected delete:
${Rr(s.diagnostics).join(`
`)}`);rr.delete(t);for(let[a,c]of Ve.entries())c&&c.libraryId===t&&c.functionId===e&&Ve.delete(a);ce.invalidateCache(t),await ce.refresh()}async function nu(t,e){if(!/^[^\s"\\]+$/.test(String(t||"")))throw new Error("Library ID cannot be empty or contain spaces, quotes or backslashes");let n=await Q.getDefaultsRaw();n=n.replace(/"LibraryID":"@library"/g,`"LibraryID":"${t}"`),n=n.replace(/"OriginalID":"@library"/,`"OriginalID":"${t}"`),n=n.replace(/"FunctionID":"@function"/,'"FunctionID":"__placeholder__"'),e&&(n=n.replace(/"Description":null/,()=>`"Description":${JSON.stringify(String(e))}`)),n=n.replace(/("OriginalID":"[^"]*"[^}]*"RowMod":")(")/,"$1A$2"),n=n.replace('"AllowCustomCodeFunctions":false','"AllowCustomCodeFunctions":true'),n=n.replace('"DirectDBAccess":0','"DirectDBAccess":2');let r=n.indexOf('"EfxFunction":[');if(r!==-1){let i=n.indexOf("[",r),s=vn(n,i,"[","]");s>i&&(n=n.substring(0,i)+"[]"+n.substring(s+1))}let o=await Q.applyChangesRaw(n);return await ce.refresh(),Rr(o.diagnostics)}async function Mr(t,e,n,r={}){let o={LibraryID:t},i,s;if(e==="table"){if(!String(n).includes("."))throw new Error("Table ID format must be NAMESPACE.TableName (e.g. ERP.Part)");i="EfxRefTable",s={...o,TableID:n,Updatable:!!r.updatable}}else if(e==="service"){if(String(n).split(":").length<3)throw new Error("Service ID format must be NAMESPACE:TYPE:Name (e.g. ERP:BO:Part)");i="EfxRefService",s={...o,ServiceID:n}}else if(e==="assembly"){if(!String(n).toLowerCase().endsWith(".dll"))throw new Error("Assembly must end in .dll");i="EfxRefAssembly",s={...o,Assembly:n}}else if(e==="library")i="EfxRefLibrary",s={...o,LibraryRef:n,Mode:Number.isInteger(r.mode)?r.mode:0};else throw new Error(`Unknown reference kind "${e}"`);let a=await Q.getLibraryRaw(t),c=JSON.stringify({...s,SysRevID:0,SysRowID:"00000000-0000-0000-0000-000000000000",RowMod:"A"});a=du(a,i,c);let l=await Q.applyChangesRaw(a);return ce.invalidateCache(t),ce._onDidChangeTreeData.fire(void 0),Rr(l.diagnostics)}async function ru(t,e,n){let r=await Q.getLibraryRaw(t),o=Sb(r,e,n),i=await Q.applyChangesRaw(o);if(uu(i.diagnostics))throw new Error(`Server rejected update:
${Rr(i.diagnostics).join(`
`)}`);ce.invalidateCache(t),ce._onDidChangeTreeData.fire(void 0)}async function ou(t){let e=we(t),n=g.workspace.textDocuments.find(r=>r.uri&&we(r.uri.fsPath)===e);if(n&&n.isDirty){_s.add(e);try{if(!await n.save())throw new Error(`Could not save ${t}`)}finally{_s.delete(e)}}}function iu(t){return t===1?g.DiagnosticSeverity.Warning:t===0?g.DiagnosticSeverity.Hint:g.DiagnosticSeverity.Error}function Yo(t){return or(t).content}function or(t){let e=t.split(/\r?\n/);if(!/^\/\/ (EFx Function|BPM Directive):/.test(e[0]||""))return{content:t,lineOffset:0};let n=u=>u.startsWith("// \u2500\u2500\u2500\u2500\u2500")||u.startsWith("// -----"),r=-1;for(let u=0;u<e.length;u++){if(n(e[u])){r=u;break}if(!e[u].startsWith("//")&&e[u].trim()!=="")break}if(r<0)return{content:t,lineOffset:0};let o=e[r],i=o.indexOf("// \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500"),s=o.indexOf("// --------------------------------------------------"),a="";i>=0?a=o.slice(i+40).trimStart():s>=0&&(a=o.slice(s+53).trimStart());let c=e.slice(r+1);if(a)return{content:[a,...c].join(`
`),lineOffset:r};let l=0;for(;l<c.length&&c[l].trim()==="";)l++;return c=c.slice(l),{content:c.join(`
`),lineOffset:r+1+l}}function nr(t){return mt.normalizeCode(t)}function su(t){return!t||t.length===0?"":t.map((e,n)=>{let r=e.ErrorLevel!==void 0?`Level ${e.ErrorLevel}`:"Error",o=e.ErrorType?` (${e.ErrorType})`:"",i=e.TableName?`
Table: ${e.TableName}`:"",s=e.ErrorText||e.Message||JSON.stringify(e);return`${n+1}. ${r}${o}${i}
${s}`}).join(`

`)}var Os="micah-bragg.epicor-efx-manager";function Ab(t){if(g.extensions.getExtension(Os)){g.window.showWarningMessage("EFx Manager has a new publisher. Uninstall the old copy to finish updating \u2014 profiles carry over; passwords and API keys need re-entering once.",{modal:!1},"Uninstall old copy").then(async f=>{if(f!=="Uninstall old copy")return;try{await g.commands.executeCommand("workbench.extensions.uninstallExtension",Os)}catch(x){g.window.showErrorMessage(`EFx: Couldn't uninstall the old copy (${x.message}). Remove "${Os}" from the Extensions view.`);return}await g.window.showInformationMessage("EFx: Old copy removed. Reload to finish.","Reload")==="Reload"&&g.commands.executeCommand("workbench.action.reloadWindow")});return}Ye.init(t),lu=t,ce=new db.EfxTreeProvider(null),Qo=g.window.createTreeView("efxLibraries",{treeDataProvider:ce}),t.subscriptions.push(Qo),At=new Bs.BpmTreeProvider(null),Zo=g.window.createTreeView("bpmMethods",{treeDataProvider:At}),t.subscriptions.push(Zo),Ls=new ub.ExecuteViewProvider,t.subscriptions.push(g.window.registerWebviewViewProvider("efxExecuteView",Ls,{webviewOptions:{retainContextWhenHidden:!0}}));let e=qb(t).catch(f=>console.error("EFx: initClient failed",f));e.then(()=>ti()),Qd.registerUpdateCommand(t),Qd.checkForUpdatesOnStartup(t);let n=async()=>{await pu(t)};t.subscriptions.push(g.commands.registerCommand("efx.manageProfiles",n)),t.subscriptions.push(g.commands.registerCommand("efx.signIn",async f=>{let w=typeof f=="string"&&f?f:Re(),x=rt().find(I=>I.name===w);if(!x)return g.window.showWarningMessage("EFx: No active profile to sign in to."),!1;try{let I=await Ye.signIn(x);return g.window.showInformationMessage(`EFx: Signed in to "${w}" as ${I}.`),w===Re()&&await En(t,w),!0}catch(I){return g.window.showErrorMessage(`EFx: Sign-in for "${w}" failed \u2014 ${I.message}`),!1}})),t.subscriptions.push(g.commands.registerCommand("efx.signOut",async f=>{let w=typeof f=="string"&&f?f:Re(),x=rt().find(I=>I.name===w);if(!x||Ye.authTypeOf(x)!=="entra"){g.window.showInformationMessage(`EFx: "${w||"(none)"}" isn't an Entra profile \u2014 nothing to sign out of.`);return}try{await Ye.signOut(x),g.window.showInformationMessage(`EFx: Signed out of "${w}".`)}catch(I){g.window.showErrorMessage(`EFx: Sign-out failed \u2014 ${I.message}`)}})),t.subscriptions.push(g.commands.registerCommand("efx.profileSettings",()=>{Ps(t,Re()||null)})),t.subscriptions.push(g.commands.registerCommand("efx.configureConnection",n)),t.subscriptions.push(g.commands.registerCommand("efx.switchProfile",async()=>{await Fb(t)})),t.subscriptions.push(g.commands.registerCommand("efx.switchCompany",async()=>{await _b(t)})),t.subscriptions.push(g.commands.registerCommand("efx.changeStorageLocation",async()=>{await g.workspace.getConfiguration("efx").update("storageLocation","",g.ConfigurationTarget.Global);let f=await hu();f&&g.window.showInformationMessage(`EFx: Storage location changed to ${f}`)})),t.subscriptions.push(g.commands.registerCommand("efx.refreshLibraries",async()=>{if(!Q){g.window.showWarningMessage("EFx: Configure connection first");return}Pr(),await ce.refresh()})),t.subscriptions.push(g.commands.registerCommand("efx.pullFunction",async f=>{if(!Q||!f)return;let w=f.libraryId,x=f.func.FunctionID;await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Pulling ${x}...`},async()=>{try{ce.invalidateCache(w);let I=await ce.getLibraryTableset(w);if(!I)return;rr.set(w,I);let L=I.EfxFunction.find(v=>v.FunctionID===x);if(!L){g.window.showErrorMessage(`Function ${x} not found`);return}let O=mt.describeBody(L.Body);if(O.unparsedFlow){g.window.showErrorMessage(`EFx: ${x} has a widget body this extension can't read. Run "EFx: DEV: Dump Function Bodies" for ${w} and share the output \u2014 pulling it as C# would corrupt the function.`);return}if(O.kind==="flow"&&!O.flow.onlyCustomCode){await Xd(t,Q,w,x,L.Body);return}let V=O.kind==="flow"?O.flow.codeNodes[0].id:null,j=V?O.flow.codeNodes[0].code:O.code,W=O.usings,H=await Ko();if(!H){g.window.showWarningMessage("EFx: Storage location not set \u2014 pull cancelled.");return}let X=Ee.join(H,w);De.mkdirSync(X,{recursive:!0});let Y=Ee.join(X,`${x}.cs`),D=[`// EFx Function: ${w}.${x}`,`// Pulled: ${new Date().toISOString()}`,W?`// Usings: ${W}`:"",V?`// Widget: ${V}`:"","// --------------------------------------------------",""].filter(v=>v!=="").join(`
`);De.writeFileSync(Y,D.replace(/\s*$/,"")+`

`+j,"utf-8"),_t(Y,j),Ve.set(we(Y),{libraryId:w,functionId:x,widgetNodeId:V});let $=await g.workspace.openTextDocument(Y);await g.window.showTextDocument($,g.ViewColumn.One),g.window.showInformationMessage(`EFx: Pulled ${w}.${x}`)}catch(I){g.window.showErrorMessage(`EFx Pull failed: ${I.message}`)}})}));let r="// --------------------------------------------------";function o(f,w,x){let{directiveToCanonicalText:I}=Lt(),L=[],O=[];for(let V of w&&w.EfxFunction||[]){if(V.LibraryID&&V.LibraryID!==f)continue;let j=V.FunctionID,W=mt.describeBody(V.Body);if(W.unparsedFlow){O.push(`${f}.${j} (widget body this extension can't read)`);continue}if(W.kind==="flow"&&!W.flow.onlyCustomCode){let $=[`// EFx Function: ${f}.${j}`,`// Pulled: ${x}`,"// Widget flow \u2014 read-only view; edit in the widget panel",r,""].join(`
`);L.push({libraryId:f,functionId:j,file:`${j}.widgets.txt`,pushable:!1,content:$+`
`+(I(W.xaml)||W.xaml)});continue}let H=W.kind==="flow"?W.flow.codeNodes[0].id:null,X=H?W.flow.codeNodes[0].code:W.code,Y=W.usings,D=[`// EFx Function: ${f}.${j}`,`// Pulled: ${x}`,Y?`// Usings: ${Y}`:"",H?`// Widget: ${H}`:"",r,""].filter($=>$!=="").join(`
`);L.push({libraryId:f,functionId:j,file:`${j}.cs`,pushable:!0,widgetNodeId:H,content:D.replace(/\s*$/,"")+`

`+X})}return{files:L,skipped:O}}async function i(f,w,x,I="ask"){let L=H=>{let X=String(H).replace(/\r\n/g,`
`),Y=X.indexOf(r);return(Y>=0?X.slice(X.indexOf(`
`,Y)+1):X).trim()},O=H=>Ee.join(f,H.libraryId,H.file),V=new Set(g.workspace.textDocuments.filter(H=>H.isDirty).map(H=>we(H.uri.fsPath))),j=w.filter(H=>V.has(we(O(H))));for(let H of j)x.push(`${H.libraryId}.${H.functionId} (open with unsaved changes)`);w=w.filter(H=>!j.includes(H));let W=w.filter(H=>{let X=O(H);if(!De.existsSync(X))return!1;try{return L(De.readFileSync(X,"utf-8"))!==L(H.content)}catch{return!1}});if(W.length){let H=W.map(D=>`${D.libraryId}.${D.functionId}`),X=H.slice(0,15).join(", ")+(H.length>15?`, +${H.length-15} more`:""),Y=I==="overwrite"?"Overwrite":I==="keep"?"Keep Local Copies":await g.window.showWarningMessage(`${W.length} local file(s) differ from Epicor (unpushed edits?): ${X}`,{modal:!0},"Overwrite","Keep Local Copies");if(!Y)return null;if(Y==="Keep Local Copies"){w=w.filter(D=>!W.includes(D));for(let D of W)x.push(`${D.libraryId}.${D.functionId} (kept local copy)`)}}for(let H of w){let X=O(H);De.mkdirSync(Ee.dirname(X),{recursive:!0}),De.writeFileSync(X,H.content,"utf-8"),_t(X,Yo(H.content)),H.pushable&&Ve.set(we(X),{libraryId:H.libraryId,functionId:H.functionId,widgetNodeId:H.widgetNodeId})}return{written:w,skipped:x}}async function s(f,w,x){let{written:I,skipped:L}=w,O=new Set(I.map(W=>W.libraryId)).size,V=`EFx: Pulled ${I.length} function(s) from ${f}${O>1?` (${O} libraries)`:""}`+(L.length?` \u2014 skipped ${L.length}: ${L.slice(0,10).join("; ")}${L.length>10?"; ...":""}`:""),j=await(L.length?g.window.showWarningMessage:g.window.showInformationMessage)(V,"Reveal in Finder","Copy Path");j==="Reveal in Finder"?await g.commands.executeCommand("revealFileInOS",g.Uri.file(x)):j==="Copy Path"&&await g.env.clipboard.writeText(x)}async function a(f=()=>{},w=()=>!1){let x=[],I=[],L=ce.libraries&&ce.libraries.length?ce.libraries:await Q.getLibraryList(),O=[...new Set(L.map(W=>W.LibraryID))].sort(),V=new Date().toISOString(),j=20;for(let W=0;W<O.length;W+=j){if(w())return{files:x,skipped:I,libCount:O.length,cancelled:!0};let H=O.slice(W,W+j);f(`${Math.min(W+j,O.length)} / ${O.length} libraries`,H.length/O.length*100);let X=null;try{let Y=await Q.request(Q.getDesignerUrl("GetLibraries"),{libraryIds:H}),D=Y&&typeof Y=="object"?Y.returnObj||Y:null;if(D&&Array.isArray(D.EfxFunction)){X=new Map(H.map($=>[$,{EfxFunction:[]}]));for(let $ of D.EfxFunction)X.has($.LibraryID)&&X.get($.LibraryID).EfxFunction.push($)}}catch{}for(let Y of H){let D=X?X.get(Y):null;if(!D)try{D=await Q.getLibrary(Y)}catch(v){I.push(`${Y} (could not load: ${v.message})`);continue}let $=o(Y,D,V);x.push(...$.files),I.push(...$.skipped)}}return{files:x,skipped:I,libCount:O.length,cancelled:!1}}t.subscriptions.push(g.commands.registerCommand("efx.pullLibrary",async f=>{if(!Q||!f?.library)return;let w=f.library.LibraryID,x=await Ko();if(!x){g.window.showWarningMessage("EFx: Storage location not set \u2014 pull cancelled.");return}let I;try{I=await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Pulling ${w}...`},async()=>{ce.invalidateCache(w);let O=await ce.getLibraryTableset(w);if(!O)throw new Error(`Library ${w} not found`);return rr.set(w,O),o(w,O,new Date().toISOString())})}catch(O){g.window.showErrorMessage(`EFx Pull failed: ${O.message}`);return}let L=await i(x,I.files,I.skipped);L&&await s(w,L,Ee.join(x,w))})),t.subscriptions.push(g.commands.registerCommand("efx.pullAllLibraries",async()=>{if(!Q){g.window.showWarningMessage("EFx: Configure connection first");return}let f=await Ko();if(!f){g.window.showWarningMessage("EFx: Storage location not set \u2014 pull cancelled.");return}let w=[],x=[],I=0;try{if(!await g.window.withProgress({location:g.ProgressLocation.Notification,title:"Pulling all libraries",cancellable:!0},async(V,j)=>{let W=await a((H,X)=>V.report({message:H,increment:X}),()=>j.isCancellationRequested);return{files:w,skipped:x,libCount:I}=W,!W.cancelled})){g.window.showInformationMessage("EFx: Pull all cancelled \u2014 nothing written.");return}}catch(O){g.window.showErrorMessage(`EFx Pull failed: ${O.message}`);return}let L=await i(f,w,x);L&&await s(`all ${I} libraries`,L,f)})),t.subscriptions.push(g.commands.registerCommand("efx.pushFunction",async(f,w=!1)=>{let x=f?.libraryId,I=f?.func?.FunctionID,L,O=[],V=[],j=(W,H)=>(W&&L&&Ub(L),{ok:W,libraryId:x,functionId:I,message:H,errors:W?[]:O.length?O:[H],diagnostics:V});if(!Q)return j(!1,"EFx: Not connected");if(f){let W=await Ko();if(!W)return g.window.showWarningMessage("EFx: Storage location not set \u2014 push cancelled."),j(!1,"EFx: Storage location not set \u2014 push cancelled.");L=Ee.join(W,x,`${I}.cs`)}else{let W=g.window.activeTextEditor;if(!W)return g.window.showWarningMessage("EFx: No active file to push"),j(!1,"EFx: No active file to push");L=W.document.uri.fsPath;let H=await wn(L);if(!H)return g.window.showWarningMessage("EFx: This file is not a pulled EFx function"),j(!1,"EFx: This file is not a pulled EFx function");if(H.isWidgetCode){x=H.libraryId,I=H.functionId;let X=await Go(L,H);return j(!!X?.ok,X?.message||"Widget push finished")}x=H.libraryId,I=H.functionId}return!L||!De.existsSync(L)?(g.window.showErrorMessage("EFx: File not found. Pull the function first."),j(!1,"EFx: File not found. Pull the function first.")):!w&&await g.window.showWarningMessage(`Push ${I} to ${x}?`,{modal:!0},"Push")!=="Push"?j(!1,"Push cancelled"):await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Pushing ${I}...`},async()=>{try{await ou(L);let W=ce.libraryCache.get(x)||await Q.getLibrary(x),H=W.EfxLibrary&&W.EfxLibrary[0];if(!H)throw new Error(`Library ${x} not found on server`);if(H.Frozen===!0){let R=H.Published?`${x} is promoted to production \u2014 demote it first (right-click the library \u2192 Demote from Production).`:`${x} is locked/frozen in Epicor. Unfreeze it before editing.`;throw new Error(R)}let X=or(De.readFileSync(L,"utf-8")),Y=X.content,D=X.lineOffset,$=W.EfxFunction.find(R=>R.FunctionID===I);if(!$)throw new Error(`Function ${I} not found on server`);let v=mt.describeBody($.Body);if(v.unparsedFlow)throw new Error(`${I} has a widget body this extension can't read \u2014 refusing to overwrite it with C#.`);if(v.kind==="flow"){let M=(await wn(L))?.widgetNodeId||(v.flow.codeNodes.length===1?v.flow.codeNodes[0].id:null);if(!M)throw new Error(`${I} has ${v.flow.codeNodes.length} custom-code widgets \u2014 edit them from the widget graph.`);let G=au(Q,x,I,$.Body);await cu(G,M,Y);let K=(await Q.getLibrary(x)).EfxFunction.find(ne=>ne.FunctionID===I),Z=mt.describeBody(K?.Body).flow?.codeNodes.find(ne=>ne.id===M);if(!Z||nr(Z.code)!==nr(Y))throw new Error("EFx Push verification failed: server widget code does not match editor text.");return l.set(g.Uri.file(L),[]),g.window.showInformationMessage(`EFx: Verified save of ${x}.${I} (widget ${M})`),ce.invalidateCache(x),Pr(),j(!0,`Verified save of ${x}.${I} (widget ${M})`)}let d=Mt.EpicorClient.extractCode($.Body),m=await Q.validateFunctionViaWrapper(x,I,Y,d.usings,"Utilities","ApplyChangesWithDiagnostics"),h=g.Uri.file(L);if(!m.saved){let R=m.diagnostics||m.errors||[];if(O=(m.errors||[]).map(String),V=R.map(M=>typeof M=="object"&&M!==null?{line:M.Line!=null?M.Line+D:null,column:M.Column??null,severity:M.Severity??2,message:[M.Code,M.Message].filter(Boolean).join(": ")||String(M)}:{line:null,column:null,severity:2,message:String(M)}),R.length>0){let M=R.map(G=>{if(typeof G=="object"&&G!==null){let ee=Math.max(0,(G.Line??1)-1)+D,K=Math.max(0,(G.Column??1)-1),Z=[G.Code,G.Message].filter(Boolean).join(": ")||String(G);return new g.Diagnostic(new g.Range(ee,K,ee,K+1),Z,g.DiagnosticSeverity.Error)}return new g.Diagnostic(new g.Range(0,0,0,1),String(G),g.DiagnosticSeverity.Error)});l.set(h,M)}throw new Error(m.errors?.[0]||m.outMsg||m.outResult||"Wrapper save failed")}let T=(await Q.getLibrary(x)).EfxFunction.find(R=>R.FunctionID===I);if(!T)throw new Error(`Verification failed: ${x}.${I} not found after save`);let k=Mt.EpicorClient.extractCode(T.Body).code;if(nr(k)!==nr(Y))throw new Error("EFx Push verification failed: wrapper returned success, but server Body does not match editor text.");l.set(h,[]),g.window.showInformationMessage(`EFx: Verified save of ${x}.${I}`);let _=rr.get(x)?.EfxFunction?.find(R=>R.FunctionID===I);return _&&m.newBody&&(_.Body=m.newBody),ce.invalidateCache(x),Pr(),j(!0,`Verified save of ${x}.${I}`)}catch(W){return console.error("EFx Push failed:",W),g.window.showErrorMessage(`EFx Push failed: ${W.message}`),j(!1,W.message)}})})),t.subscriptions.push(g.commands.registerCommand("efx.regenerateLibrary",async f=>{if(!Q){g.window.showWarningMessage("EFx: Configure connection first");return}let w;if(f?.library?.LibraryID)w=f.library.LibraryID;else if(f?.libraryId)w=f.libraryId;else{let x=g.window.activeTextEditor;if(x){let I=Ve.get(we(x.document.uri.fsPath));I&&!I.isBpm&&(w=I.libraryId)}}w||(w=await g.window.showInputBox({prompt:"Library ID to regenerate / validate",placeHolder:"e.g. PimberlyFuncts"})),w&&await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Validating ${w}...`},async()=>{try{let I=(await Q.regenerateLibrary(w)).errors||[];if(I.length===0){g.window.showInformationMessage(`EFx: ${w} validated with no reported errors`);return}let L=su(I),O=await g.workspace.openTextDocument({language:"markdown",content:`# EFx Validation Errors: ${w}

\`\`\`text
${L}
\`\`\`
`});await g.window.showTextDocument(O,g.ViewColumn.Two),g.window.showWarningMessage(`EFx: ${w} has ${I.length} validation error(s)`)}catch(x){g.window.showErrorMessage(`EFx Validate failed: ${x.message}`)}})})),t.subscriptions.push(g.commands.registerCommand("efx.executeFunction",async f=>{if(!Q||!f)return;let w=ir(),x=w?w.companies||[]:[],I=Pt()||x[0]||"",L=(ce.libraries||[]).find(V=>V.LibraryID===f.libraryId),O=L?!L.Published:!1;await Ls.load(Q,f.libraryId,f.func.FunctionID,f.signatures,x,I,ce,O)})),t.subscriptions.push(g.commands.registerCommand("efx.demoteLibrary",async f=>{if(!(!Q||!f||await g.window.showWarningMessage(`Demote ${f.library.LibraryID} from production?`,{modal:!0},"Demote")!=="Demote"))try{await Q.demoteFromProduction(f.library.LibraryID),g.window.showInformationMessage(`EFx: Demoted ${f.library.LibraryID}`),await ce.refresh()}catch(x){g.window.showErrorMessage(`EFx Demote failed: ${x.message}`)}})),t.subscriptions.push(g.commands.registerCommand("efx.promoteLibrary",async f=>{if(!(!Q||!f||await g.window.showWarningMessage(`Promote ${f.library.LibraryID} to production?`,{modal:!0},"Promote")!=="Promote"))try{await Q.promoteToProduction(f.library.LibraryID),g.window.showInformationMessage(`EFx: Promoted ${f.library.LibraryID}`),await ce.refresh()}catch(x){g.window.showErrorMessage(`EFx Promote failed: ${x.message}`)}})),t.subscriptions.push(g.commands.registerCommand("efx.newFunction",async f=>{if(!Q){g.window.showWarningMessage("EFx: Configure connection first");return}let w;if(f&&f.library?w=f.library.LibraryID:f&&f.libraryId?w=f.libraryId:w=await g.window.showInputBox({prompt:"Library ID to add the function to",placeHolder:"e.g. PaintLineFuncts"}),!w)return;let x=await g.window.showInputBox({prompt:"New Function ID",placeHolder:"e.g. MyNewFunction",validateInput:Y=>!Y||Y.trim().length===0?"Function ID is required":/\s/.test(Y)?"Function ID cannot contain spaces":null});if(!x)return;let I=await g.window.showInputBox({prompt:"Description (optional)",placeHolder:"Short description of the function"}),L=["string","int","decimal","bool","DateTime","System.Data.DataSet","System.Data.DataTable","Custom\u2026"];async function O(Y){let D=[];for(;;){let $=await g.window.showInputBox({prompt:`${Y} param name (leave blank to finish)`,placeHolder:"e.g. partNum",ignoreFocusOut:!0});if(!$)break;let v=await g.window.showQuickPick(L.map(m=>({label:m})),{placeHolder:`Data type for "${$}"`,ignoreFocusOut:!0});if(!v)break;let d=v.label;if(d==="Custom\u2026"){let m=await g.window.showInputBox({prompt:"Enter full .NET type name",placeHolder:"e.g. Erp.Tablesets.SalesOrderTableset",ignoreFocusOut:!0});if(!m)break;d=m}D.push({ArgumentName:$,DataType:d})}return D}let j=(await g.window.showQuickPick([{label:"Skip \u2014 add later",value:!1},{label:"Add request params now",value:!0}],{placeHolder:"Add request parameters?",ignoreFocusOut:!0}))?.value?await O("Request"):[],H=(await g.window.showQuickPick([{label:"Skip \u2014 add later",value:!1},{label:"Add response params now",value:!0}],{placeHolder:"Add response parameters?",ignoreFocusOut:!0}))?.value?await O("Response"):[],X=[...j.map((Y,D)=>({...Y,Response:!1,Order:D})),...H.map((Y,D)=>({...Y,Response:!0,Order:D}))];await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Creating ${x}...`},async()=>{try{let Y=await eu(w,x,I,X);Y.diagnostics.length>0?g.window.showWarningMessage(`EFx: ${x} created with diagnostics:
${Y.diagnostics.join(`
`)}`):g.window.showInformationMessage(`EFx: Created ${w}.${x} \u2713`),X.length>0&&(Y.signaturesSaved?g.window.showInformationMessage(`EFx: Saved ${X.length} parameter(s) for ${x} \u2713`):g.window.showWarningMessage(`EFx: Function created but signatures failed: ${Y.signatureError}. Add them via \u2699 Edit Signatures in the Execute panel.`))}catch(Y){g.window.showErrorMessage(`EFx: Create function failed: ${Y.message}`)}})})),t.subscriptions.push(g.commands.registerCommand("efx.deleteFunction",async f=>{if(!Q){g.window.showWarningMessage("EFx: Configure connection first");return}if(!f){g.window.showWarningMessage("EFx: Delete must be invoked from a function in the tree.");return}let w=f.libraryId,x=f.func&&f.func.FunctionID;if(!w||!x){g.window.showErrorMessage("EFx: Could not determine library/function from selection.");return}await g.window.showWarningMessage(`Delete function "${x}" from library "${w}"? This cannot be undone.`,{modal:!0},"Delete")==="Delete"&&await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Deleting ${x}...`},async()=>{try{await tu(w,x);let L="",O=ei(Re()),V=O&&Ee.join(O,"Libraries",w,`${x}.cs`);if(V&&De.existsSync(V)){let j=g.workspace.textDocuments.find(W=>we(W.uri.fsPath)===we(V));if(j&&j.isDirty)L=" (local file kept, it has unsaved changes)";else try{await g.workspace.fs.delete(g.Uri.file(V),{useTrash:!0}),L=" (local file moved to Trash)"}catch(W){L=` (local file is still there: ${W.message})`}}g.window.showInformationMessage(`EFx: Deleted ${w}.${x} \u2713${L}`)}catch(L){g.window.showErrorMessage(`EFx: Delete function failed: ${L.message}`)}})})),t.subscriptions.push(g.commands.registerCommand("efx.newLibrary",async()=>{if(!Q){g.window.showWarningMessage("EFx: Configure connection first");return}let f=await g.window.showInputBox({prompt:"New Library ID",placeHolder:"e.g. MyNewLibrary",validateInput:x=>!x||x.trim().length===0?"Library ID is required":/\s/.test(x)?"Library ID cannot contain spaces":null});if(!f)return;let w=await g.window.showInputBox({prompt:"Description (optional)",placeHolder:"Short description of the library"});await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Creating library ${f}...`},async()=>{try{let x=await nu(f,w);x.length>0?g.window.showWarningMessage(`EFx: Library ${f} created with diagnostics:
${x.join(`
`)}`):g.window.showInformationMessage(`EFx: Created library ${f} \u2713`)}catch(x){g.window.showErrorMessage(`EFx: Create library failed: ${x.message}`)}})})),t.subscriptions.push(g.commands.registerCommand("efx.addTable",async f=>{if(!Q||!f)return;let w=f.libraryId,x=["ERP.Part","ERP.PartBin","ERP.PartCost","ERP.PartPlant","ERP.PartUOM","ERP.PartWhse","ERP.PartCOO","ERP.PartPC","ERP.PartRev","ERP.Customer","ERP.CustCnt","ERP.ShipTo","ERP.OrderHed","ERP.OrderDtl","ERP.OrderRel","ERP.QuoteHed","ERP.QuoteDtl","ERP.JobHead","ERP.JobAsmbl","ERP.JobMtl","ERP.JobOper","ERP.ShipHead","ERP.ShipDtl","ERP.PurchaseOrder","ERP.PODetail","ERP.PORel","ERP.Vendor","ERP.VendPart","ERP.PriceLst","ERP.PriceLstParts","ERP.LaborDtl","ERP.LaborHed","ERP.PlantWhse","ERP.PartTran","ERP.Country","ERP.Currency","ERP.UD01","ERP.UD02","ERP.UD03","ERP.UD04","ERP.UD05","ERP.UD06","ERP.UD07","ERP.UD08","ERP.UD09","ERP.UD10","ICE.UD11","ICE.UD12","ICE.UD13","ICE.UD14","ICE.UD15","ICE.UD16","ICE.UD17","ICE.UD18","ICE.UD19","ICE.UD20"].sort(),I=[{label:"$(edit) Enter manually...",alwaysShow:!0,manual:!0},...x.map(j=>({label:j,manual:!1}))],L=await g.window.showQuickPick(I,{placeHolder:"Select a table or enter manually (format: ERP.Part)",matchOnDescription:!0});if(!L)return;let O;if(L.manual?O=await g.window.showInputBox({prompt:"Table ID",placeHolder:"e.g. ERP.PartBin or ICE.UD11",validateInput:j=>!j||!j.includes(".")?"Format must be NAMESPACE.TableName":null}):O=L.label,!O)return;let V=await g.window.showQuickPick([{label:"Read-only",value:!1},{label:"Updatable",value:!0}],{placeHolder:"Read-only or Updatable?"});V&&await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Adding table ${O}...`},async()=>{try{let j=await Mr(w,"table",O,{updatable:V.value});j.length>0?g.window.showWarningMessage(`EFx: Table added with diagnostics: ${j.join(", ")}`):g.window.showInformationMessage(`EFx: Added table ${O} to ${w} \u2713`)}catch(j){g.window.showErrorMessage(`EFx: Add table failed: ${j.message}`)}})})),t.subscriptions.push(g.commands.registerCommand("efx.setTableUpdatable",async f=>{if(!Q){g.window.showWarningMessage("EFx: Configure connection first");return}if(!f||!f.row){g.window.showWarningMessage("EFx: Must be invoked from a table in the tree.");return}let w=f.row.LibraryID,x=f.row.TableID,I=f.row.Updatable;if(!w||!x){g.window.showErrorMessage("EFx: Could not determine library/table from selection.");return}let L=await g.window.showQuickPick([{label:"$(lock) Read-only",value:!1,description:I===!1?"current":""},{label:"$(edit) Updatable",value:!0,description:I===!0?"current":""}],{placeHolder:`${x} \u2014 choose access mode`});!L||L.value===I||await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Updating ${x}...`},async()=>{try{await ru(w,x,L.value),g.window.showInformationMessage(`EFx: ${x} set to ${L.value?"Updatable":"Read-only"} \u2713`)}catch(O){g.window.showErrorMessage(`EFx: Set updatable failed: ${O.message}`)}})})),t.subscriptions.push(g.commands.registerCommand("efx.addService",async f=>{if(!Q||!f)return;let w=f.libraryId,x=["ERP:BO:Part","ERP:BO:PartBin","ERP:BO:PartWhse","ERP:BO:PartCost","ERP:BO:PartTran","ERP:BO:Customer","ERP:BO:ShipTo","ERP:BO:SalesOrder","ERP:BO:QuoteMgr","ERP:BO:JobEntry","ERP:BO:JobStatus","ERP:BO:CustShip","ERP:BO:SubShipD","ERP:BO:PurchaseOrder","ERP:BO:Receipt","ERP:BO:Vendor","ERP:BO:LaborDtl","ERP:BO:PriceLst","ERP:BO:Currency","ERP:BO:Country","ERP:BO:Inventory","ICE:BO:UD11","ICE:BO:UD12","ICE:BO:UD13","ICE:BO:UD14","ICE:BO:UD15","ICE:BO:UD16","ICE:BO:UD17","ICE:BO:UD18","ICE:BO:UD19","ICE:BO:UD20","ICE:LIB:EfxLibraryDesigner"].sort(),I=[{label:"$(edit) Enter manually...",alwaysShow:!0,manual:!0},...x.map(V=>({label:V,manual:!1}))],L=await g.window.showQuickPick(I,{placeHolder:"Select a service or enter manually (format: ERP:BO:Part)"});if(!L)return;let O;L.manual?O=await g.window.showInputBox({prompt:"Service ID",placeHolder:"e.g. ERP:BO:Part or ICE:BO:UD11",validateInput:V=>!V||V.split(":").length<3?"Format must be NAMESPACE:TYPE:Name":null}):O=L.label,O&&await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Adding service ${O}...`},async()=>{try{let V=await Mr(w,"service",O,{});V.length>0?g.window.showWarningMessage(`EFx: Service added with diagnostics: ${V.join(", ")}`):g.window.showInformationMessage(`EFx: Added service ${O} to ${w} \u2713`)}catch(V){g.window.showErrorMessage(`EFx: Add service failed: ${V.message}`)}})})),t.subscriptions.push(g.commands.registerCommand("efx.addAssembly",async f=>{if(!Q||!f)return;let w=f.libraryId,x=["Newtonsoft.Json.dll","Ice.Contracts.BO.DynamicQuery.dll","Ice.Contracts.BO.BAQDesigner.dll","Erp.Contracts.BO.Part.dll","Erp.Contracts.BO.JobEntry.dll","Erp.Contracts.BO.SalesOrder.dll","Erp.Contracts.BO.QuoteMgr.dll","Erp.Contracts.BO.CustShip.dll","Erp.Contracts.BO.PurchaseOrder.dll","Erp.Contracts.BO.LaborDtl.dll","Erp.Contracts.BO.Inventory.dll","Erp.Contracts.BO.Customer.dll","Erp.Contracts.BO.Vendor.dll","Ice.Contracts.BO.UD11.dll","Ice.Contracts.BO.UD15.dll","System.Net.Http.dll","System.Xml.dll","System.Linq.dll"].sort(),I=[{label:"$(edit) Enter manually...",alwaysShow:!0,manual:!0},...x.map(V=>({label:V,manual:!1}))],L=await g.window.showQuickPick(I,{placeHolder:"Select an assembly or enter manually (include .dll)"});if(!L)return;let O;L.manual?O=await g.window.showInputBox({prompt:"Assembly filename",placeHolder:"e.g. Newtonsoft.Json.dll",validateInput:V=>!V||!V.toLowerCase().endsWith(".dll")?"Must end in .dll":null}):O=L.label,O&&await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Adding assembly ${O}...`},async()=>{try{let V=await Mr(w,"assembly",O,{});V.length>0?g.window.showWarningMessage(`EFx: Assembly added with diagnostics: ${V.join(", ")}`):g.window.showInformationMessage(`EFx: Added assembly ${O} to ${w} \u2713`)}catch(V){g.window.showErrorMessage(`EFx: Add assembly failed: ${V.message}`)}})})),t.subscriptions.push(g.commands.registerCommand("efx.addLibraryRef",async f=>{if(!Q||!f)return;let w=f.libraryId,I=(ce.libraries||[]).map(W=>W.LibraryID).filter(W=>W!==w).sort(),L=[{label:"$(edit) Enter manually...",alwaysShow:!0,manual:!0},...I.map(W=>({label:W,manual:!1}))],O=await g.window.showQuickPick(L,{placeHolder:I.length>0?"Select a library to reference":"Enter library ID (refresh tree first to get suggestions)"});if(!O)return;let V;if(O.manual?V=await g.window.showInputBox({prompt:"Library ID to reference",placeHolder:"e.g. LogFuncts",validateInput:W=>!W||W.trim().length===0?"Library ID is required":null}):V=O.label,!V)return;let j=await g.window.showQuickPick([{label:"Normal (0)",value:0,description:"Standard reference"},{label:"Read-only (1)",value:1,description:"Cannot call mutating functions"},{label:"Hidden (2)",value:2,description:"Not visible in designer"}],{placeHolder:"Reference mode"});j&&await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Adding library ref ${V}...`},async()=>{try{let W=await Mr(w,"library",V,{mode:j.value});W.length>0?g.window.showWarningMessage(`EFx: Library ref added with diagnostics: ${W.join(", ")}`):g.window.showInformationMessage(`EFx: Added library ref ${V} to ${w} \u2713`)}catch(W){g.window.showErrorMessage(`EFx: Add library ref failed: ${W.message}`)}})}));let c=g.languages.createDiagnosticCollection("epicor-bpm");t.subscriptions.push(c);let l=g.languages.createDiagnosticCollection("epicor-efx");t.subscriptions.push(l);let u=new Map;function p(f){return u.has(f)||u.set(f,{status:"idle",timer:null}),u.get(f)}function y(f,w){let x=p(f);if(x.status==="running"||x.status==="dirty"){x.timer&&(clearTimeout(x.timer),x.timer=null),x.status="dirty";return}x.timer&&clearTimeout(x.timer),x.timer=setTimeout(()=>{x.timer=null,x.status="running",A(f,w)},500)}async function A(f,w){if(u.get(f))try{if(!ve||!w.isBpm||!w.functionDefinition)return;let I=g.workspace.textDocuments.find(H=>we(H.uri.fsPath)===we(f)),L=or(I?I.getText():De.readFileSync(f,"utf-8")),O=L.content,V=L.lineOffset,j=await ve.validateCustomCode(O,w.functionDefinition),W=g.Uri.file(f);if(!j||j.length===0)c.set(W,[]);else{let H=j.map(X=>{let Y=Math.max(0,(X.Span?.start?.line??1)-1),D=Math.max(Y,(X.Span?.end?.line??Y+1)-1),$=Y+V,v=D+V,d=Math.max(0,X.Span?.start?.column??0),m=Math.max(0,X.Span?.end?.column??d+1),h=new g.Range($,d,v,m),b=iu(X.Severity),T=`${X.Code}: ${X.Message}`;return new g.Diagnostic(h,T,b)});c.set(W,H)}}catch{}finally{let I=u.get(f);if(!I)return;let L=I.status==="dirty";I.status="idle",L&&(I.status="running",A(f,w))}}t.subscriptions.push(g.workspace.onDidOpenTextDocument(async f=>{let w=f.uri.fsPath;if(!w.endsWith(".cs")||Ve.has(we(w)))return;let x=g.workspace.getConfiguration("efx").get("storageLocation");!x||!w.startsWith(String(x))||await wn(w)})),t.subscriptions.push(g.workspace.onDidChangeTextDocument(f=>{let w=f.document.uri.fsPath,x=Ve.get(we(w));x&&x.isBpm&&x.functionDefinition&&y(w,x),x&&!x.isBpm&&!x.widgetNodeId&&!x.isWidgetCode&&Q&&P(w,x)})),t.subscriptions.push(g.workspace.onDidSaveTextDocument(async f=>{let w=we(f.uri.fsPath);if(_s.has(w))return;let x=await wn(f.uri.fsPath);if(x?.isWidgetCode){await Go(f.uri.fsPath,x);return}!x||x.isBpm||!Q||!ir()?.autoPush||await g.commands.executeCommand("efx.pushFunction",null,!0)})),t.subscriptions.push(g.workspace.onDidCloseTextDocument(f=>{let w=f.uri.fsPath,x=Ve.get(we(w));if(x&&x.isBpm){c.delete(f.uri);let I=u.get(w);I?.timer&&clearTimeout(I.timer),u.delete(w)}if(x&&!x.isBpm){l.delete(f.uri);let I=C.get(w);I?.timer&&clearTimeout(I.timer),C.delete(w)}if(x&&!f.isDirty&&ir()?.autoClean)try{De.unlinkSync(w),Ve.delete(we(w))}catch{}}));let C=new Map;function B(f){return C.has(f)||C.set(f,{status:"idle",timer:null}),C.get(f)}function P(f,w){let x=B(f);if(x.status==="running"||x.status==="dirty"){x.timer&&(clearTimeout(x.timer),x.timer=null),x.status="dirty";return}x.timer&&clearTimeout(x.timer),x.timer=setTimeout(()=>{x.timer=null,x.status="running",q(f,w)},1500)}async function q(f,w){if(C.get(f))try{if(!Q||!w.libraryId||!w.functionId||w.widgetNodeId||w.isWidgetCode)return;let I=g.workspace.textDocuments.find(v=>we(v.uri.fsPath)===we(f)),L=or(I?I.getText():De.readFileSync(f,"utf-8")),O=L.content,V=L.lineOffset,j=rr.get(w.libraryId),W=j?.EfxFunction?.find(v=>v.FunctionID===w.functionId);if(W){let v=Mt.EpicorClient.extractCode(W.Body).code;if(nr(v)===nr(O)){l.set(g.Uri.file(f),[]);return}}let H=W?Mt.EpicorClient.extractCode(W.Body).usings:"",{diagnostics:X,saved:Y,newBody:D}=await Q.validateFunctionViaWrapper(w.libraryId,w.functionId,O,H,"Utilities","ApplyChangesWithDiagnostics",j);Y&&j&&W&&(W.Body=D),Y&&_t(f,O);let $=g.Uri.file(f);if(!X||X.length===0)l.set($,[]);else{let v=X.map(d=>{if(typeof d=="object"&&d!==null){let h=Number.isInteger(d.Line)?d.Line:void 0,b=Number.isInteger(d.Column)?d.Column-1:void 0,T=Math.max(0,(d.Span?.start?.line??h??1)-1),k=Math.max(T,(d.Span?.end?.line??h??T+1)-1),F=T+V,_=k+V,R=Math.max(0,d.Span?.start?.column??b??0),M=Math.max(0,d.Span?.end?.column??R+1),G=iu(d.Severity),ee=[d.Code,d.Message].filter(Boolean).join(": ");return new g.Diagnostic(new g.Range(F,R,_,M),ee||String(d),G)}let m=String(d).match(/\((\d+),(\d+)\).*?(error|warning|info)\s+(CS\w+)?:?\s*(.*)/i);if(m){let h=Math.max(0,parseInt(m[1])-1)+V,b=Math.max(0,parseInt(m[2])-1),T=m[3].toLowerCase();return new g.Diagnostic(new g.Range(h,b,h,b+1),`${m[4]?m[4]+": ":""}${m[5]}`,T==="warning"?g.DiagnosticSeverity.Warning:T==="info"?g.DiagnosticSeverity.Information:g.DiagnosticSeverity.Error)}return new g.Diagnostic(new g.Range(0,0,0,1),String(d),g.DiagnosticSeverity.Error)});l.set($,v)}}catch{}finally{let I=C.get(f);if(!I)return;let L=I.status==="dirty";I.status="idle",L&&(I.status="running",q(f,w))}}t.subscriptions.push(g.commands.registerCommand("efx.bpm.refresh",async()=>{if(!ve){g.window.showWarningMessage("BPM: Configure connection first");return}await At.refresh()})),t.subscriptions.push(g.commands.registerCommand("efx.bpm.openWidgetPanel",async f=>{if(!ve){g.window.showWarningMessage("BPM: Configure connection first");return}let w;if((f?.directive||f instanceof Bs.BpmDirectiveNode)&&(w=f.directive),!w){g.window.showWarningMessage("BPM: Select a directive");return}pb(t,ve,w)})),t.subscriptions.push(g.commands.registerCommand("efx.openFunctionWidgets",async f=>{if(!Q){g.window.showWarningMessage("EFx: Configure connection first");return}let w=f?.libraryId,x=f?.func?.FunctionID||f?.functionId;if(!w||!x){g.window.showWarningMessage("EFx: Select a function");return}try{await Xd(t,Q,w,x,f?.func?.Body)}catch(I){g.window.showErrorMessage(`EFx: Could not open widget graph \u2014 ${I.message}`)}})),t.subscriptions.push(g.commands.registerCommand("efx.widget.openCode",async f=>{if(!f?.meta||!f.nodeId)return;let x=await Xo();if(!x){g.window.showWarningMessage("EFx: Storage location not set \u2014 cannot open widget code.");return}let{filePath:I,functionDefinition:L}=await E(f,x,!0),O=await g.workspace.openTextDocument(I);await g.window.showTextDocument(O,g.ViewColumn.One),g.window.showInformationMessage(`Widget "${f.label}" opened \u2014 save to push it back to Epicor.`),L&&y(I,Ve.get(we(I)))}));async function E(f,w,x){let I=f.meta,L=D=>String(D||"").replace(/[^a-zA-Z0-9_\-. ]/g,"_"),O=I.kind==="bpm",V=O?Ee.join(w,"Widgets","BPM",L(I.bpMethodCode),L(I.name)):Ee.join(w,"Widgets",L(I.libraryId),L(I.functionId));De.mkdirSync(V,{recursive:!0});let j=Ee.join(V,`${L(f.nodeId)}.cs`),W=null;if(O&&ve&&I.source!=="DQ")try{let D=I.source||"BO";W=Pe.definitionFor(D,await ve.getBpmMethod(D,I.bpMethodCode),I.directiveId)}catch{}let H=(O?[`// BPM Directive: ${I.name}`,`// Source: ${I.source||"BO"}`,`// Method: ${I.bpMethodCode}`,`// Type: ${mb(I.directiveType,I.source||"BO")}`,`// DirectiveID: ${I.directiveId}`]:[`// EFx Function: ${I.libraryId}.${I.functionId}`]).concat([`// Widget Code: ${f.nodeId} (${f.label})`,`// Pulled: ${new Date().toISOString()}`,"// Saving this file pushes the code back into this widget.","// --------------------------------------------------",""]),Y=!!g.workspace.textDocuments.find(D=>we(D.uri.fsPath)===we(j)&&D.isDirty);if(!Y&&!x&&De.existsSync(j)){let D=Yo(De.readFileSync(j,"utf-8"));Y=mt.normalizeCode(D)!==mt.normalizeCode(f.code)}return Y||(De.writeFileSync(j,H.join(`
`)+`
`+(f.code||""),"utf-8"),_t(j,f.code||"")),Ve.set(we(j),{isWidgetCode:!0,nodeId:f.nodeId,widgetMeta:I,isBpm:O,libraryId:O?"__BPM__":I.libraryId,functionId:O?I.directiveId:I.functionId,bpmMethodCode:I.bpMethodCode,source:I.source||"BO",directiveId:I.directiveId,directiveType:I.directiveType,functionDefinition:W}),{filePath:j,functionDefinition:W,kept:Y}}async function S(f,w,x){let I=Pe.bpmSourceOf(f),L=Pe.directiveTypeLabel(I,f.DirectiveType),O=Ee.join(x,"BPM",Fs(f.BpMethodCode));De.mkdirSync(O,{recursive:!0});let V=f.Name.replace(/[^a-zA-Z0-9_\-. ]/g,"_"),j=Ee.join(O,`${L}_${V}.cs`),W=[`// BPM Directive: ${f.Name}`,`// Source: ${I}`,`// Method: ${f.BpMethodCode}`,`// Type: ${L}`,`// Enabled: ${f.IsEnabled}`,`// Group: ${f.DirectiveGroup||"(none)"}`,`// DirectiveID: ${f.DirectiveID}`,`// Pulled: ${new Date().toISOString()}`,"// --------------------------------------------------",""].join(`
`);De.writeFileSync(j,W+w,"utf-8"),_t(j,w);let H=I==="DQ"?null:Pe.definitionFor(I,await ve.getBpmMethod(I,f.BpMethodCode),f.DirectiveID);return Ve.set(we(j),{libraryId:"__BPM__",functionId:f.DirectiveID,bpmMethodCode:f.BpMethodCode,source:I,directiveId:f.DirectiveID,directiveType:f.DirectiveType,isBpm:!0,functionDefinition:H}),{filePath:j,typeLabel:L,functionDefinition:H}}t.subscriptions.push(g.commands.registerCommand("efx.bpm.pullDirective",async f=>{if(!ve){g.window.showWarningMessage("BPM: Configure connection first");return}let w;if(f&&f.directive)w=f.directive;else if(f instanceof Bs.BpmDirectiveNode)w=f.directive;else{g.window.showWarningMessage("BPM: Select a directive to pull");return}let{code:x,hasCustomCode:I}=Pe.extractBpmCode(w.Body);if(!I){g.window.showWarningMessage(`BPM: "${w.Name}" has no custom C# code \u2014 it uses widget actions only`);return}await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Pulling BPM: ${w.Name}...`},async()=>{try{let L=await Xo();if(!L){g.window.showWarningMessage("BPM: Storage location not set \u2014 pull cancelled.");return}let{filePath:O,typeLabel:V,functionDefinition:j}=await S(w,x,L),W=await g.workspace.openTextDocument(O);if(await g.window.showTextDocument(W,g.ViewColumn.One),g.window.showInformationMessage(`BPM: Pulled ${V} directive "${w.Name}"`),j){let H=Ve.get(we(O));y(O,H)}}catch(L){g.window.showErrorMessage(`BPM Pull failed: ${L.message}`)}})}));async function N(f,w){let x=Yo(De.readFileSync(f,"utf-8")),I=w.source||"BO";await ve.saveBody(I,w.bpmMethodCode,w.directiveId,j=>Pe.replaceBpmCode(j,x));let O=((await ve.getBpmMethod(I,w.bpmMethodCode))?.BpDirective||[]).find(j=>j.DirectiveID===w.directiveId),V=O?Pe.extractBpmCode(O.Body).code:null;if(V===null||mt.normalizeCode(V)!==mt.normalizeCode(x))throw new Error("BPM push verification failed: server directive code does not match the file.");_t(f,x)}t.subscriptions.push(g.commands.registerCommand("efx.bpm.pushDirective",async f=>{if(!ve){g.window.showWarningMessage("BPM: Configure connection first");return}let w,x;if(f&&f.directive){let L=f.directive,O=Pe.directiveTypeLabel(Pe.bpmSourceOf(L),L.DirectiveType),V=L.Name.replace(/[^a-zA-Z0-9_\-. ]/g,"_"),j=await Xo();if(!j){g.window.showWarningMessage("BPM: Storage location not set \u2014 push cancelled.");return}w=Ee.join(j,"BPM",Fs(L.BpMethodCode),`${O}_${V}.cs`),x=await wn(w)}else{let L=g.window.activeTextEditor;if(!L){g.window.showWarningMessage("BPM: No active file to push");return}w=L.document.uri.fsPath,x=await wn(w)}if(x?.isWidgetCode){await Go(w,x);return}if(!x||!x.isBpm){g.window.showWarningMessage("BPM: This file is not a pulled BPM directive. Pull it first.");return}if(!w||!De.existsSync(w)){g.window.showErrorMessage("BPM: File not found. Pull the directive first.");return}await g.window.showWarningMessage(`Push BPM directive to ${x.bpmMethodCode}?`,{modal:!0},"Push")==="Push"&&await g.window.withProgress({location:g.ProgressLocation.Notification,title:"Pushing BPM directive..."},async()=>{try{await ou(w),await N(w,x),g.window.showInformationMessage(`BPM: Pushed directive to ${x.bpmMethodCode} \u2713`),x.functionDefinition&&y(w,x);let L=x.bpmMethodCode.split(".");(x.source||"BO")!=="BO"?At.invalidateSource(x.source):L.length>=3&&At.invalidateService(L[0].toUpperCase(),L[1],L[2])}catch(L){g.window.showErrorMessage(`BPM Push failed: ${L.message}`)}})}));async function U(f){let w=rt();if(w.length<1)return g.window.showWarningMessage("EFx: No profiles configured. Add profiles via Manage Profiles first."),null;let x=await g.window.showQuickPick(w.map(O=>({label:O.name,description:O.serverUrl,profile:O})),{placeHolder:f,ignoreFocusOut:!0});if(!x)return null;let I;if(x.profile.companies.length===1?I=x.profile.companies[0]:I=await g.window.showQuickPick(x.profile.companies,{placeHolder:`Company on ${x.profile.name}`,ignoreFocusOut:!0}),!I)return null;let L=await Ye.preflight(x.profile);return L?(g.window.showErrorMessage(`EFx: ${L}`),null):new hb.KineticMetaFXClient(Ye.clientConfig(x.profile,I))}t.subscriptions.push(g.commands.registerCommand("efx.dev.dumpFunctionBody",async()=>{if(!Q){g.window.showErrorMessage("EFx: Not connected \u2014 configure a profile first.");return}let f=await g.window.showInputBox({prompt:"Library ID to dump",ignoreFocusOut:!0});if(!f)return;let w=g.window.createOutputChannel("EFx Function Body Dump");w.show(!0),w.appendLine(`Fetching ${f}...`);try{let I=(await Q.getLibrary(f.trim()))?.EfxFunction||[];w.appendLine(`Got ${I.length} function(s)
`);for(let L of I){let O=mt.describeBody(L.Body);if(w.appendLine("=".repeat(70)),w.appendLine(`${L.FunctionID}  Kind=${L.Kind}  \u2192 ${mt.bodyKindLabel(O)}`),O.kind==="flow"){w.appendLine(`  envelope property: ${O.xamlProp||"(raw XAML)"}`);for(let V of O.flow.codeNodes)w.appendLine(`  code widget ${V.id} (${V.label}), ${V.code.split(`
`).length} lines`)}w.appendLine("  --- raw Body ---"),w.appendLine(L.Body||"(empty)"),w.appendLine("")}}catch(x){w.appendLine(`ERROR: ${x.message}`)}})),t.subscriptions.push(g.commands.registerCommand("efx.dev.dumpBpmXaml",async()=>{if(!ve){g.window.showErrorMessage("EFx: Not connected \u2014 configure a profile first.");return}let f=await g.window.showInputBox({prompt:"BPM method code",value:"Erp.BO.Labor.Update",ignoreFocusOut:!0});if(!f)return;let w=g.window.createOutputChannel("EFx Widget XAML Dump");w.show(!0),w.appendLine(`Fetching ${f}...`);try{let x=Pe.inferBpmSource(f.trim()),L=(await ve.getBpmMethod(x,f.trim()))?.BpDirective||[];w.appendLine(`Got ${L.length} directive(s)
`);for(let O of L){let V=Pe.directiveTypeLabel(x,O.DirectiveType);if(w.appendLine("=".repeat(70)),w.appendLine(`[${V}] "${O.Name}"  enabled=${O.IsEnabled}  group=${O.DirectiveGroup||"(none)"}`),!O.Body){w.appendLine("  (no body)");continue}let j=[...new Set([...O.Body.matchAll(/<(\w+Action)\b/g)].map(X=>X[1]))];w.appendLine(`  Action elements: ${j.join(", ")||"(none found)"}`);let W=0,H=0;for(;;){let X=O.Body.indexOf("CustomCodeAction",W);if(X<0)break;let Y='Code="',D=O.Body.indexOf(Y,X);if(D<0){W=X+1;continue}let $=D+Y.length,v=$;for(;v<O.Body.length&&O.Body[v]!=='"';){if(O.Body[v]==="&"){let h=O.Body.indexOf(";",v);if(h<0)break;v=h+1;continue}v++}let d=O.Body.slice($,v),m=Pe.xmlDecode(d);w.appendLine(`
  --- CustomCodeAction[${H++}] ---`),w.appendLine(m),W=v+1}H===0&&(w.appendLine(`
  No CustomCodeAction found \u2014 full XAML body:`),w.appendLine(O.Body))}}catch(x){w.appendLine(`ERROR: ${x.message}`)}})),t.subscriptions.push(g.commands.registerCommand("efx.compareLibraries",()=>{gb.show(t)})),t.subscriptions.push(g.commands.registerCommand("efx.searchFunctions",async()=>{await Zd(Q,{})})),t.subscriptions.push(g.commands.registerCommand("efx.searchInLibrary",async f=>{await Zd(Q,{libraryId:f?.library?.LibraryID||f?.libraryId})}));let z={context:t,getClient:()=>Q,getBpmClient:()=>ve,treeProvider:()=>ce,bpmTreeProvider:()=>At,clientReady:()=>e,getProfiles:rt,setProfiles:Ur,getActiveProfileName:Re,setActiveProfileName:qr,getActiveProfile:ir,getActiveCompany:Pt,profileRootNoPrompt:ei,profileSecretKey:Je,activateProfile:f=>En(t,f),applyActiveCompany:f=>js(t,f),normalizeFsPath:we,stripGeneratedHeaderInfo:or,formatBOUpdErrors:su,bpmMethodDirName:Fs,resolveMapping:wn,pushWidgetCodeFile:Go,pushFunctionCommand:f=>g.commands.executeCommand("efx.pushFunction",f,!0),buildLibraryFiles:o,writePulledFiles:i,collectAllLibraryFiles:a,writeDirectiveFile:S,corePushDirective:N,writeWidgetFile:E,recordBase:_t,coreCreateFunction:eu,coreDeleteFunction:tu,coreCreateLibrary:nu,coreAddReference:Mr,coreSetTableUpdatable:ru,efxDiagnostics:l,pulledTablesets:rr,clearSearchCache:Pr};new yb(t,z,wb.buildOps(z)).start()}var kt={ignoreFocusOut:!0};function rt(){let e=g.workspace.getConfiguration("efx").get("profiles");return Array.isArray(e)?e:[]}async function Ur(t){await g.workspace.getConfiguration("efx").update("profiles",t,g.ConfigurationTarget.Global)}function Re(){return g.workspace.getConfiguration("efx").get("activeProfile")||""}async function qr(t){await g.workspace.getConfiguration("efx").update("activeProfile",t,g.ConfigurationTarget.Global)}function Pt(){return g.workspace.getConfiguration("efx").get("activeCompany")||""}async function jr(t){await g.workspace.getConfiguration("efx").update("activeCompany",t,g.ConfigurationTarget.Global)}function ir(){let t=Re();return t&&rt().find(e=>e.name===t)||null}function Je(t,e){return`efx.profile.${t}.${e}`}var qs=Ye.authTypeOf;function Ps(t,e){bb.open(t,{getProfiles:rt,setProfiles:Ur,getActiveProfileName:Re,setActiveProfileName:qr,getActiveCompany:Pt,setActiveCompany:jr,activateProfile:n=>En(t,n),profileSecretKey:Je,profileRootNoPrompt:ei,authTypeOf:qs,EpicorClient:Mt.EpicorClient,auth:Ye},e)}function ti(){let t=Re(),e=Pt(),n=t&&e?`${t} / ${e}`:t||"";Qo&&(Qo.description=n),Zo&&(Zo.description=n)}async function pu(t){let e=rt(),n=Re(),r=[];r.push({label:"$(add) New Profile\u2026",description:"Create a new Epicor environment profile",action:"new"});for(let i of e){let s=i.name===n;r.push({label:`${s?"$(check) ":"$(blank) "}${i.name}`,description:i.serverUrl||"",detail:`${i.username||"(no user)"} \u2022 ${(i.companies||[]).join(", ")||"no companies"}`,action:"use",profileName:i.name})}e.length>0&&(r.push({label:"$(settings-gear) Profile Settings\u2026",description:"Edit any profile in the settings panel",action:"edit"}),r.push({label:"$(trash) Delete Profile\u2026",action:"delete"})),r.push({label:"$(history) Classic wizard\u2026",description:"Old step-by-step editor (fallback)",action:"classic"});let o=await g.window.showQuickPick(r,{placeHolder:e.length===0?"No profiles yet \u2014 create your first one":`Select a profile to activate, or manage profiles (${e.length} configured)`,ignoreFocusOut:!0});if(o){if(o.action==="new")Ps(t,null);else if(o.action==="use")await En(t,o.profileName);else if(o.action==="edit")Ps(t,n||e[0].name);else if(o.action==="delete"){let i=await kb("Select profile to delete");i&&await Nb(t,i)}else if(o.action==="classic"){let i=await g.window.showQuickPick([{label:"$(add) New profile",name:null},...e.map(s=>({label:s.name,name:s.name}))],{placeHolder:"Classic wizard \u2014 new or edit",ignoreFocusOut:!0});if(!i)return;i.name?await $b(t,i.name):await Ib(t)}}}async function kb(t){let e=rt();if(e.length===0)return g.window.showInformationMessage("EFx: No profiles configured."),null;let n=await g.window.showQuickPick(e.map(r=>({label:r.name,description:r.serverUrl||"",detail:r.username||"",profileName:r.name})),{placeHolder:t,ignoreFocusOut:!0});return n?n.profileName:null}async function Ib(t){let e={name:"",serverUrl:"",username:"",companies:[]};if(!await fu(t,e,!0))return;let r=rt();if(r.some(o=>o.name===e.name)){g.window.showErrorMessage(`EFx: Profile "${e.name}" already exists.`);return}r.push(e),await Ur(r),r.length===1||await Tb(e.name)?await En(t,e.name):g.window.showInformationMessage(`EFx: Profile "${e.name}" saved.`)}async function Tb(t){let e=await g.window.showQuickPick([{label:"Activate now",value:!0},{label:"Save only",value:!1}],{placeHolder:`Activate profile "${t}"?`,ignoreFocusOut:!0});return e?e.value:!1}async function $b(t,e){let n=rt(),r=n.findIndex(a=>a.name===e);if(r<0)return;let o=JSON.parse(JSON.stringify(n[r])),i=o.name;if(await fu(t,o,!1)){if(o.name!==i){let a=await t.secrets.get(Je(i,"password")),c=await t.secrets.get(Je(i,"apiKey"));a&&await t.secrets.store(Je(o.name,"password"),a),c&&await t.secrets.store(Je(o.name,"apiKey"),c),await t.secrets.delete(Je(i,"password")),await t.secrets.delete(Je(i,"apiKey")),Re()===i&&await qr(o.name)}n[r]=o,await Ur(n),Re()===o.name?await En(t,o.name):g.window.showInformationMessage(`EFx: Profile "${o.name}" updated.`)}}async function Nb(t,e){if(await g.window.showWarningMessage(`Delete profile "${e}"? This will remove its stored credentials.`,{modal:!0},"Delete")!=="Delete")return;let r=rt().filter(o=>o.name!==e);await Ur(r),await t.secrets.delete(Je(e,"password")),await t.secrets.delete(Je(e,"apiKey")),Re()===e&&(await qr(""),await jr(""),Q=null,ve=null,ce.setClient(null),At.setClient(null),ti()),g.window.showInformationMessage(`EFx: Profile "${e}" deleted.`)}async function fu(t,e,n){let r=await g.window.showInputBox({...kt,prompt:n?"Profile name (e.g. Dev, Prod, Pilot)":"Profile name",value:e.name,validateInput:C=>!C||!C.trim()?"Name is required":/^[A-Za-z0-9_\-. ]+$/.test(C)?null:"Use letters, numbers, space, dash, dot, underscore"});if(r===void 0)return!1;e.name=r.trim();let o=await g.window.showInputBox({...kt,prompt:"Epicor Server URL",value:e.serverUrl,placeHolder:"https://your-epicor-server/your-app",validateInput:C=>!C||!C.trim()?"Server URL is required":null});if(o===void 0||(e.serverUrl=o.trim(),!await Bb(e)))return!1;let i=qs(e)==="basic",s=await g.window.showInputBox({...kt,prompt:i?"Username":"Epicor user ID (sign-in itself goes through Entra)",value:e.username,validateInput:C=>!C||!C.trim()?"Username is required":null});if(s===void 0)return!1;e.username=s.trim();let a=n||!i?null:await t.secrets.get(Je(e.name,"password")),c=n&&i;if(!n&&i){let C=await g.window.showQuickPick([{label:"Keep existing password",value:!1},{label:"Change password",value:!0}],{placeHolder:"Password",ignoreFocusOut:!0});if(!C)return!1;c=C.value}if(c){let C=await g.window.showInputBox({...kt,prompt:`Password for ${e.username}`,password:!0,validateInput:B=>B?null:"Password is required"});if(C===void 0)return!1;await t.secrets.store(Je(e.name,"password"),C),a=C}let l=n?"":await t.secrets.get(Je(e.name,"apiKey"))||"",u=n;if(!n){let C=await g.window.showQuickPick([{label:"Keep existing API key",value:!1},{label:"Change API key",value:!0},{label:"Clear API key",value:"clear"}],{placeHolder:"API Key",ignoreFocusOut:!0});if(!C)return!1;C.value==="clear"?(await t.secrets.delete(Je(e.name,"apiKey")),l="",u=!1):u=C.value===!0}if(u){let C=await g.window.showInputBox({...kt,prompt:"API Key (leave blank if not required)",password:!0,value:""});if(C===void 0)return!1;await t.secrets.store(Je(e.name,"apiKey"),C||""),l=C||""}let p=await Lb(t,e,a,l);if(p===void 0)return!1;e.companies=p;let y=await g.window.showQuickPick([{label:"No \u2014 push manually",value:!1},{label:"Yes \u2014 auto-push on file save",value:!0}],{placeHolder:"Auto-push changes to Epicor when you save a .cs file?",ignoreFocusOut:!0});if(y===void 0)return!1;e.autoPush=y.value;let A=await g.window.showQuickPick([{label:"No \u2014 keep the local file after closing",value:!1},{label:"Yes \u2014 delete the local file when its tab is closed (only if fully saved)",value:!0}],{placeHolder:"Delete the local .cs file automatically when you close it?",ignoreFocusOut:!0});return A===void 0?!1:(e.autoClean=A.value,!0)}async function Bb(t){let e=qs(t),n=await g.window.showQuickPick([{label:"Basic \u2014 username + password",description:e==="basic"?"current":"",value:"basic"},{label:"Entra SSO \u2014 Microsoft sign-in (cloud)",description:e==="entra"?"current":"",value:"entra"}],{placeHolder:"Authentication",ignoreFocusOut:!0});if(!n)return!1;if(t.authType=n.value,n.value==="basic")return delete t.clientId,delete t.tenantId,delete t.scope,!0;let r=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,o=/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/,i=await g.window.showInputBox({...kt,prompt:"Entra client ID \u2014 the Kinetic native app registration",value:t.clientId||"",validateInput:c=>r.test((c||"").trim())?null:"Client ID must be a GUID"});if(i===void 0)return!1;let s=await g.window.showInputBox({...kt,prompt:"Entra tenant ID (GUID) or domain",value:t.tenantId||"",validateInput:c=>{let l=(c||"").trim();return r.test(l)||o.test(l)?null:"Tenant must be a GUID or a domain"}});if(s===void 0)return!1;let a=await g.window.showInputBox({...kt,prompt:"API scope",placeHolder:"api://<webAppId>/<scopeName>",value:t.scope||"",validateInput:c=>{let l=(c||"").trim();return l?/\s/.test(l)?"One scope, no spaces":null:"Scope is required"}});return a===void 0?!1:(t.clientId=i.trim(),t.tenantId=s.trim(),t.scope=a.trim(),!0)}async function Lb(t,e,n,r){let o=!e.companies||e.companies.length===0,i;if(o)i="fetch";else{let s=[],a=Re()===e.name,c=Pt();a&&e.companies.length>1&&s.push({label:"$(arrow-right) Switch active company",description:`currently ${c||"(none)"}`,value:"switch"}),s.push({label:"$(check) Keep current selection",description:(e.companies||[]).join(", "),value:"keep"}),s.push({label:"$(refresh) Re-fetch from server",description:"Discover companies again via UserFile",value:"fetch"}),s.push({label:"$(list-selection) Pick from current list",description:"Multi-select among already saved companies",value:"pick"}),s.push({label:"$(edit) Enter manually",description:"Comma-separated list",value:"manual"});let l=await g.window.showQuickPick(s,{placeHolder:"Companies",ignoreFocusOut:!0});if(!l)return;if(i=l.value,i==="keep")return e.companies;if(i==="switch"){let u=await g.window.showQuickPick(e.companies.map(p=>({label:`${p===c?"$(check) ":"$(blank) "}${p}`,company:p})),{placeHolder:`Active company (profile: ${e.name})`,ignoreFocusOut:!0});return u?(u.company!==c&&await js(t,u.company),e.companies):void 0}}if(i==="fetch"){let s=await Ob(e,n,r);return s===void 0?void 0:s}return i==="pick"?await mu(e.companies,e.companies):await Jo(e.companies)}async function Ob(t,e,n){if(!e)return g.window.showWarningMessage("EFx: Cannot fetch companies \u2014 no password available. Falling back to manual entry."),await Jo(t.companies);let r=t.companies&&t.companies[0]||"",o=await g.window.showInputBox({...kt,prompt:"Default company (used to authenticate the discovery call)",placeHolder:"your default company code",value:r,validateInput:l=>!l||!l.trim()?"Default company is required":null});if(o===void 0)return;let i=o.trim(),s;try{s=await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Fetching companies for ${t.username}...`},async()=>await new Mt.EpicorClient(Ye.draftBasicConfig({serverUrl:t.serverUrl,company:i,username:t.username,password:e,apiKey:n})).getUserCompanies())}catch(l){return await g.window.showErrorMessage(`EFx: Could not fetch companies \u2014 ${l.message}`,{modal:!1},"Enter Manually","Cancel")!=="Enter Manually"?void 0:await Jo([i])}if(!s||s.length===0)return await g.window.showWarningMessage(`EFx: Server returned no companies for user "${t.username}". Enter manually?`,"Enter Manually","Cancel")!=="Enter Manually"?void 0:await Jo([i]);let a=Array.from(new Set([i,...s]));return await mu(a,a)}async function mu(t,e){let n=new Set(e||[]),r=t.map(i=>({label:i,picked:n.has(i)})),o=await g.window.showQuickPick(r,{canPickMany:!0,placeHolder:"Select companies to include in this profile",ignoreFocusOut:!0});if(o){if(o.length===0){g.window.showWarningMessage("EFx: At least one company is required.");return}return o.map(i=>i.label)}}async function Jo(t){let e=await g.window.showInputBox({...kt,prompt:"Companies (comma-separated)",value:(t||[]).join(", "),validateInput:n=>!n||!n.trim()||n.split(",").map(o=>o.trim()).filter(Boolean).length===0?"At least one company is required":null});if(e!==void 0)return e.split(",").map(n=>n.trim()).filter(Boolean)}async function En(t,e){let n=rt().find(i=>i.name===e);if(!n){g.window.showErrorMessage(`EFx: Profile "${e}" not found.`);return}let r=await Ye.preflight(n);if(r){g.window.showErrorMessage(`EFx: ${r}`);return}let o=Pt();n.companies.includes(o)||(o=n.companies[0]),await qr(e),await jr(o),Q=new Mt.EpicorClient(Ye.clientConfig(n,o)),ce.setClient(Q),ve=new Pe.BpmClient(Q),At.setClient(ve),await ce.refresh(),ti(),g.window.showInformationMessage(`EFx: Active profile "${e}" (company ${o})`)}async function Fb(t){let e=rt();if(e.length===0){await g.window.showInformationMessage("EFx: No profiles configured. Create one?","Create Profile")==="Create Profile"&&await pu(t);return}let n=Re(),r=await g.window.showQuickPick(e.map(o=>({label:`${o.name===n?"$(check) ":"$(blank) "}${o.name}`,description:o.serverUrl||"",profileName:o.name})),{placeHolder:"Switch to profile",ignoreFocusOut:!0});r&&await En(t,r.profileName)}async function _b(t){let e=ir();if(!e){g.window.showWarningMessage("EFx: No active profile. Manage Profiles first.");return}if(!e.companies||e.companies.length===0){g.window.showWarningMessage(`EFx: Profile "${e.name}" has no companies configured. Edit the profile to add some.`);return}if(e.companies.length===1){g.window.showInformationMessage(`EFx: Only one company in profile "${e.name}" (${e.companies[0]}).`);return}let n=Pt(),r=await g.window.showQuickPick(e.companies.map(o=>({label:`${o===n?"$(check) ":"$(blank) "}${o}`,company:o})),{placeHolder:`Active company (profile: ${e.name})`,ignoreFocusOut:!0});r&&r.company!==n&&await js(t,r.company)}async function js(t,e){let n=ir();if(!n)return;if(!n.companies.includes(e)){g.window.showErrorMessage(`EFx: "${e}" is not in profile "${n.name}".`);return}let r=await Ye.preflight(n);if(r){g.window.showErrorMessage(`EFx: ${r}`);return}await jr(e),Q=new Mt.EpicorClient(Ye.clientConfig(n,e)),ce.setClient(Q),ve=new Pe.BpmClient(Q),At.setClient(ve),await ce.refresh(),ti(),g.window.showInformationMessage(`EFx: Active company \u2192 ${e}`)}async function hu(){let t=g.workspace.getConfiguration("efx"),e=t.get("storageLocation");if(e&&String(e).trim())return String(e).trim();let n=await g.window.showQuickPick([{label:"Use default location (VS Code internal storage)",value:"default"},{label:"Choose a folder...",value:"custom"}],{placeHolder:"EFx: Where should pulled functions and BPM directives be stored?",ignoreFocusOut:!0});if(!n)return null;let r;if(n.value==="default")r=Ee.join(lu.globalStorageUri.fsPath,"EpicorExtension");else{let o=await g.window.showOpenDialog({canSelectFolders:!0,canSelectFiles:!1,canSelectMany:!1,openLabel:"Select EFx Storage Folder"});if(!o||o.length===0)return null;r=Ee.join(o[0].fsPath,"EpicorExtension")}return De.mkdirSync(r,{recursive:!0}),await t.update("storageLocation",r,g.ConfigurationTarget.Global),g.window.showInformationMessage(`EFx: Storage location set to ${r}`),r}async function Xo(){let t=await hu();if(!t)return null;let n=(Re()||"Default").replace(/[^a-zA-Z0-9_\-. ]/g,"_");return Ee.join(t,n)}function ei(t){let e=g.workspace.getConfiguration("efx").get("storageLocation"),n=e&&String(e).trim();return!n||!t?null:Ee.join(n,String(t).replace(/[^a-zA-Z0-9_\-. ]/g,"_"))}async function Ko(){let t=await Xo();return t?Ee.join(t,"Libraries"):null}function Fs(t){return String(t||"").replace(/[^a-zA-Z0-9_\-. ]/g,"_")}function Mb(t){let e;try{e=De.readFileSync(t,"utf-8")}catch{return{}}let n={};for(let r of e.split(/\r?\n/).slice(0,12)){let o=r.match(/^\/\/\s*([A-Za-z ]+):\s*(.*)$/);o&&(n[o[1].trim()]=o[2].trim())}return n}function Pb(t){return t?t.kind==="bpm"?ve?fb(ve,{DirectiveID:t.directiveId,Source:t.source||"BO",BpMethodCode:t.bpMethodCode,Name:t.name,DirectiveType:t.directiveType}):null:Q?au(Q,t.libraryId,t.functionId):null:null}var Rb=Es();function _t(t,e){Rb.record(ei(Re()),t,e)}function Ub(t){try{_t(t,Yo(De.readFileSync(t,"utf-8")))}catch{}}async function Go(t,e){let n=Pb(e.widgetMeta);if(!n)return g.window.showWarningMessage("EFx: Configure connection first"),{ok:!1,message:"EFx: Configure connection first"};let{content:r}=or(De.readFileSync(t,"utf-8"));return await g.window.withProgress({location:g.ProgressLocation.Notification,title:`Pushing widget ${e.nodeId}...`},async()=>{try{return await cu(n,e.nodeId,r),_t(t,r),g.window.showInformationMessage(`${n.heading}: widget "${e.nodeId}" saved.`),e.widgetMeta.kind==="efx"&&(ce.invalidateCache(e.widgetMeta.libraryId),Pr()),{ok:!0,message:`${n.heading}: widget "${e.nodeId}" saved.`}}catch(o){return g.window.showErrorMessage(`Widget push failed: ${o.message}`),{ok:!1,message:`Widget push failed: ${o.message}`}}})}async function wn(t){let e=we(t),n=Ve.get(e);if(n)return n;if(!t.endsWith(".cs")||!De.existsSync(t))return null;let r=Mb(t),o=r["Widget Code"]?String(r["Widget Code"]).split(" (")[0].trim():null;if(r["BPM Directive"]&&r.Method&&r.DirectiveID){if(!ve)return null;let i=r.Method,s=r.DirectiveID,a=Pe.bpmSourceOf({Source:r.Source}),c=Pe.directiveTypeFromLabel(a,r.Type);try{let l=a==="DQ"?null:Pe.definitionFor(a,await ve.getBpmMethod(a,i),s),u={libraryId:"__BPM__",functionId:s,bpmMethodCode:i,source:a,directiveId:s,directiveType:c,isBpm:!0,functionDefinition:l};return o&&(u.isWidgetCode=!0,u.nodeId=o,u.widgetMeta={kind:"bpm",source:a,bpMethodCode:i,directiveId:s,directiveType:c,name:r["BPM Directive"]}),Ve.set(e,u),u}catch{return null}}if(r["EFx Function"]){if(o){let l=String(r["EFx Function"]).indexOf("."),u=l>0?String(r["EFx Function"]).slice(0,l):Ee.basename(Ee.dirname(Ee.dirname(t))),p=l>0?String(r["EFx Function"]).slice(l+1):Ee.basename(Ee.dirname(t)),y={libraryId:u,functionId:p,isWidgetCode:!0,nodeId:o,widgetMeta:{kind:"efx",libraryId:u,functionId:p}};return Ve.set(e,y),y}let i=Ee.basename(t,".cs"),s=Ee.basename(Ee.dirname(t)),a=r.Widget?String(r.Widget).split(" (")[0].trim():null,c={libraryId:s,functionId:i,widgetNodeId:a};return Ve.set(e,c),c}return null}async function qb(t){let e=Re();if(!e)return;let n=rt().find(o=>o.name===e);if(!n||await Ye.preflight(n))return;let r=Pt();n.companies.includes(r)||(r=n.companies[0]||""),r&&(r!==Pt()&&await jr(r),Q=new Mt.EpicorClient(Ye.clientConfig(n,r)),ce.setClient(Q),ve=new Pe.BpmClient(Q),At.setClient(ve))}function jb(){}

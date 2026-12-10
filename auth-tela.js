// auth-tela.js — Autenticação multiusuário por tela (TMAC Online)
// Coleção Firestore: operadores_acesso
// Doc (novo esquema): { telas: string[], usuario, senha, nome, primeiroAcesso, ativo, criadoEm, atualizadoEm }
// Doc (esquema legado, ainda suportado para não quebrar logins não migrados): { tela: string, ... }
import{collection,query,where,getDocs,doc,updateDoc,Timestamp}from"https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js";
import{unidadesDoOperador,ehUnidadeValida}from"./unidade.js";

const SESSAO_MS=8*60*60*1000; // 8 horas

function keys(tela){
  return{
    user:"auth_"+tela+"_user",
    nome:"auth_"+tela+"_nome",
    doc:"auth_"+tela+"_doc",
    ts:"auth_"+tela+"_ts",
    unidades:"auth_"+tela+"_unidades",
    unidade:"auth_"+tela+"_unidade"
  };
}

export function verificarSessao(tela){
  const k=keys(tela);
  try{
    const ts=parseInt(localStorage.getItem(k.ts)||"0");
    const ok=localStorage.getItem(k.user)&&ts>0&&(Date.now()-ts)<SESSAO_MS;
    if(ok){
      // Sessao antiga (antes da multiunidade) nao tem unidades salvas: vale Quixere
      const unidades=lerUnidades(localStorage.getItem(k.unidades));
      const salva=localStorage.getItem(k.unidade);
      const unidade=unidades.includes(salva)?salva:(unidades.length===1?unidades[0]:null);
      return{logado:true,usuario:localStorage.getItem(k.user),nome:localStorage.getItem(k.nome),docId:localStorage.getItem(k.doc),unidades,unidade};
    }
    Object.values(k).forEach(key=>localStorage.removeItem(key));
  }catch(ignore){}
  return{logado:false};
}

function lerUnidades(txt){
  try{
    const arr=JSON.parse(txt||"null");
    return unidadesDoOperador({unidades:Array.isArray(arr)?arr:[]});
  }catch(ignore){return unidadesDoOperador({});}
}

function salvarSessao(tela,usuario,nome,docId,unidades){
  const k=keys(tela);
  const lista=unidadesDoOperador({unidades:unidades||[]});
  localStorage.setItem(k.user,usuario);
  localStorage.setItem(k.nome,nome);
  localStorage.setItem(k.doc,docId);
  localStorage.setItem(k.ts,Date.now().toString());
  localStorage.setItem(k.unidades,JSON.stringify(lista));
  // Uma unidade so: fica definida. Duas: a tela pergunta (definirUnidadeSessao)
  if(lista.length===1)localStorage.setItem(k.unidade,lista[0]);
  else localStorage.removeItem(k.unidade);
}

// Operador com acesso as duas unidades escolhe em qual vai trabalhar nesta tela
export function definirUnidadeSessao(tela,unidade){
  const k=keys(tela);
  const lista=lerUnidades(localStorage.getItem(k.unidades));
  if(!ehUnidadeValida(unidade)||!lista.includes(unidade))return false;
  localStorage.setItem(k.unidade,unidade);
  return true;
}

export async function fazerLogin(db,tela,usuario,senha){
  if(!usuario||!senha)return{ok:false,erro:"Preencha usuário e senha."};
  const uLower=usuario.trim().toLowerCase();
  // Esquema novo: operador com acesso a várias telas (array "telas")
  let snap=await getDocs(query(collection(db,"operadores_acesso"),
    where("telas","array-contains",tela),where("usuario","==",uLower)));
  let d=snap.docs.find(x=>x.data().ativo!==false);
  if(!d){
    // Esquema legado: operador com 1 doc por tela (campo "tela" único) — compatibilidade
    snap=await getDocs(query(collection(db,"operadores_acesso"),
      where("tela","==",tela),where("usuario","==",uLower)));
    d=snap.docs.find(x=>x.data().ativo!==false);
  }
  if(!d)return{ok:false,erro:"Usuário ou senha incorretos."};
  const data=d.data();
  if(data.senha!==senha)return{ok:false,erro:"Usuário ou senha incorretos."};
  const unidades=unidadesDoOperador(data);
  if(data.primeiroAcesso){
    return{ok:true,primeiroAcesso:true,docId:d.id,usuario:data.usuario,nome:data.nome,unidades};
  }
  salvarSessao(tela,data.usuario,data.nome,d.id,unidades);
  return{ok:true,primeiroAcesso:false,logado:true,docId:d.id,usuario:data.usuario,nome:data.nome,unidades,unidade:unidades.length===1?unidades[0]:null};
}

export async function salvarNovaSenha(db,tela,docId,usuario,nome,novaSenha,unidades){
  // Como o documento agora é único por operador (válido para todas as suas telas),
  // atualizar a senha aqui já reflete em todas as telas às quais ele tem acesso.
  await updateDoc(doc(db,"operadores_acesso",docId),{senha:novaSenha,primeiroAcesso:false,atualizadoEm:Timestamp.fromDate(new Date())});
  // Telas atuais chamam sem "unidades": o valor e relido do cadastro para nao perder o acesso ao Pecem
  let lista=unidades;
  if(!Array.isArray(lista)){
    try{
      const s=await getDocs(query(collection(db,"operadores_acesso"),where("usuario","==",usuario)));
      const d=s.docs.find(x=>x.id===docId);
      lista=unidadesDoOperador(d?d.data():{});
    }catch(ignore){lista=unidadesDoOperador({});}
  }
  salvarSessao(tela,usuario,nome,docId,lista);
  const ul=unidadesDoOperador({unidades:lista});
  return{logado:true,usuario,nome,docId,unidades:ul,unidade:ul.length===1?ul[0]:null};
}

export function fazerLogout(tela){
  const k=keys(tela);
  Object.values(k).forEach(key=>localStorage.removeItem(key));
}

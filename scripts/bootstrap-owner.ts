import {getPayload} from 'payload'
import config from '../payload.config'

const ownerEmail=process.env.OWNER_EMAIL
const ownerPassword=process.env.OWNER_PASSWORD
const headEmail=process.env.HEAD_OF_NEWS_EMAIL
const headPassword=process.env.HEAD_OF_NEWS_PASSWORD
const production=process.env.NODE_ENV==='production'

if(!ownerEmail||!ownerPassword){
  if(production) throw new Error('OWNER_EMAIL and OWNER_PASSWORD are required. Refusing to start without a provisioned owner account.')
  console.warn('Owner bootstrap skipped: set OWNER_EMAIL and OWNER_PASSWORD to provision the first owner.')
  process.exit(0)
}
if(production&&(!headEmail||!headPassword)){
  throw new Error('HEAD_OF_NEWS_EMAIL and HEAD_OF_NEWS_PASSWORD are required in production to provision the protected newsroom editor account.')
}

const payload=await getPayload({config})

async function provision(email:string,password:string,role:'owner'|'head-of-news',displayName:string){
  const existing=await payload.find({collection:'users',where:{email:{equals:email}},limit:1,overrideAccess:true})
  if(existing.docs.length){
    if((existing.docs[0] as any).role!==role) throw new Error(email+' already belongs to a different role. Refusing to change privileges automatically.')
    console.log(role+' account already provisioned.')
    return
  }
  if(role==='owner'){
    const users=await payload.find({collection:'users',limit:1,overrideAccess:true})
    if(users.totalDocs>0) throw new Error('Users already exist but OWNER_EMAIL is not an owner. Provision an owner manually before startup.')
  }
  await payload.create({collection:'users',overrideAccess:true,data:{email,password,role,displayName}})
  console.log(role+' account provisioned.')
}

await provision(ownerEmail,ownerPassword,'owner','Publisher / Super Administrator')
if(headEmail&&headPassword) await provision(headEmail,headPassword,'head-of-news','Head of News')
else console.warn('Head of News bootstrap skipped: set HEAD_OF_NEWS_EMAIL and HEAD_OF_NEWS_PASSWORD.')

# Bakes soft shadows (how hidden each spot is) into one image and packs the model into a small binary file.
import bpy, sys, math, time, json, gzip, numpy as np
out=sys.argv[sys.argv.index("--")+1]; ob=bpy.data.objects["courthouse"]; sc=bpy.context.scene
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
bpy.ops.object.modifier_apply(modifier="wn")
me=ob.data; uv=me.uv_layers.new(name="ao"); t=time.time()
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0006,area_weight=0,correct_aspect=True,scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT"); print("UV",round(time.time()-t,1),"s")
S=4096; img=bpy.data.images.new("ao",S,S,float_buffer=False); img.colorspace_settings.name="Non-Color"; img.generated_color=(1,1,1,1)
for m in me.materials:
    m.use_nodes=True; n=m.node_tree.nodes.new("ShaderNodeTexImage"); n.image=img; m.node_tree.nodes.active=n
bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,.2)); bpy.context.object.select_set(False)
ob.select_set(True); bpy.context.view_layer.objects.active=ob
w=bpy.data.worlds.new("w"); sc.world=w; w.light_settings.distance=2.6
c=bpy.context.preferences.addons["cycles"].preferences; c.compute_device_type="METAL"; c.get_devices()
for q in c.devices: q.use=q.type=="METAL"
sc.render.engine="CYCLES"; sc.cycles.device="GPU"; sc.cycles.samples=128; sc.render.bake.margin=6
t=time.time(); bpy.ops.object.bake(type="AO"); print("BAKE",round(time.time()-t,1),"s")
sc.render.image_settings.file_format="WEBP"; sc.render.image_settings.color_mode="RGB"; sc.render.image_settings.quality=72; sc.view_settings.view_transform="Raw"
img.save_render(out+"/courthouse-shade.webp",scene=sc); img.scale(S//2,S//2); img.save_render(out+"/courthouse-shade-small.webp",scene=sc)  # small one for phones
# ---- pack: position 3x16 bit, normal 3x8 bit, image position 2x16 bit, triangles by material
me=ob.data; me.calc_loop_triangles(); nl=len(me.loops); nt=len(me.loop_triangles)
co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get("co",co); co=co.reshape(-1,3)[:, [0,2,1]]*np.array([1,1,-1],np.float32)
vi=np.empty(nl,np.int32); me.loops.foreach_get("vertex_index",vi)
no=np.empty(nl*3,np.float32); me.corner_normals.foreach_get("vector",no); no=no.reshape(-1,3)[:, [0,2,1]]*np.array([1,1,-1],np.float32)
u=np.empty(nl*2,np.float32); me.uv_layers["ao"].data.foreach_get("uv",u); u=u.reshape(-1,2)
tl=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get("loops",tl); mi=np.empty(nt,np.int32); me.loop_triangles.foreach_get("material_index",mi)
lo=co.min(0); size=float((co.max(0)-lo).max())
P=np.round((co[vi]-lo)/size*65535).astype(np.uint16); N=np.round(no*127).astype(np.int8); U=np.round(np.clip(u,0,1)*65535).astype(np.uint16)
key=np.concatenate([P,N.view(np.uint8).astype(np.uint16),U],1); uq,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1)
tri=inv[tl].reshape(-1,3); order=[]; groups=[]; start=0; names=[m.name for m in me.materials]
for i,n in enumerate(names):
    g=tri[mi==i]; order.append(g); groups.append([n,start,len(g)*3]); start+=len(g)*3
idx=np.concatenate(order).reshape(-1)
first=np.full(len(ix),-1,np.int64); seen,pos=np.unique(idx,return_index=True); rank=np.argsort(np.argsort(pos)); remap=np.zeros(len(ix),np.int64); remap[seen]=rank; idx=remap[idx].astype(np.uint32)
src=ix[seen[np.argsort(pos)]]; P,N,U=P[src],N[src],U[src]; n=len(src)
pad=lambda a,w: np.concatenate([a,np.zeros((len(a),w-a.shape[1]),a.dtype)],1)
head=json.dumps({"n":n,"i":len(idx),"lo":[float(x) for x in lo],"size":size,"groups":groups}).encode(); head+=b" "*(-(len(head)+4)%4)
open(out+"/courthouse.bin","wb").write(gzip.compress(len(head).to_bytes(4,"little")+head+pad(P,4).tobytes()+U.tobytes()+pad(N,4).tobytes()+idx.tobytes(), 9, mtime=0))
print("VERTS",n,"TRIS",len(idx)//3)

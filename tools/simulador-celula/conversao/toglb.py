import sys, time
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TDocStd import TDocStd_Document
from OCP.TCollection import TCollection_ExtendedString, TCollection_AsciiString
from OCP.IFSelect import IFSelect_RetDone
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.RWGltf import RWGltf_CafWriter
from OCP.collections import IndexedDataMap_TCollection_AsciiString_TCollection_AsciiString as InfoMap
from OCP.Message import Message_ProgressRange
from OCP.RWMesh import RWMesh_CoordinateSystem
src, out, lin = sys.argv[1], sys.argv[2], float(sys.argv[3])
t0=time.time()
doc=TDocStd_Document(TCollection_ExtendedString("doc"))
r=STEPCAFControl_Reader(); r.SetNameMode(True); r.SetColorMode(True); r.SetLayerMode(False)
assert r.ReadFile(src)==IFSelect_RetDone
r.Transfer(doc); print('read', round(time.time()-t0),'s', flush=True)
shape=r.Reader().OneShape()
BRepMesh_IncrementalMesh(shape, lin, False, 0.6, True)
print('mesh', round(time.time()-t0),'s', flush=True)
w=RWGltf_CafWriter(TCollection_AsciiString(out), True)
w.ChangeCoordinateSystemConverter().SetInputLengthUnit(0.001)
w.ChangeCoordinateSystemConverter().SetInputCoordinateSystem(RWMesh_CoordinateSystem.RWMesh_CoordinateSystem_Zup)
ok=w.Perform(doc, InfoMap(), Message_ProgressRange())
print('glb', ok, round(time.time()-t0),'s', flush=True)

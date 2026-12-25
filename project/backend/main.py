from enum import Enum

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="mvp1-backend", docs_url="/docs", openapi_url="/openapi.json")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class Estado(str, Enum):
    activo = "activo"
    baja = "baja"


class Usuario(BaseModel):
    usuarioId: int = Field(examples=[1])
    nombre: str = Field(examples=["Ana"])
    email: str | None = Field(default=None, description="Correo opcional")
    estado: Estado = Estado.activo


class UsuarioInput(BaseModel):
    nombre: str = Field(min_length=1, description="Nombre visible")
    email: str | None = None


class UsuarioLista(BaseModel):
    data: list[Usuario]
    totalCount: int


class Rol(BaseModel):
    rolId: int
    companyId: int
    nombre: str


USERS: dict[int, Usuario] = {
    1: Usuario(usuarioId=1, nombre="Ana", email="ana@example.com"),
    2: Usuario(usuarioId=2, nombre="Luis"),
    3: Usuario(usuarioId=3, nombre="Marta", estado=Estado.baja),
}


@app.get("/v2/users/list", response_model=UsuarioLista, summary="Lista usuarios")
def list_users(pnum: int = 1, size: int = 10):
    items = list(USERS.values())
    start = (pnum - 1) * size
    return UsuarioLista(data=items[start : start + size], totalCount=len(items))


@app.get("/v2/users/{user_id}", response_model=Usuario, summary="Detalle de usuario")
def get_user(user_id: int):
    if user_id not in USERS:
        raise HTTPException(status_code=404, detail="No existe")
    return USERS[user_id]


@app.post("/v2/users", response_model=Usuario, status_code=201, summary="Crea usuario")
def create_user(body: UsuarioInput):
    new_id = max(USERS) + 1
    USERS[new_id] = Usuario(usuarioId=new_id, nombre=body.nombre, email=body.email)
    return USERS[new_id]


@app.put("/v2/users/{user_id}", response_model=Usuario, summary="Actualiza usuario")
def update_user(user_id: int, body: UsuarioInput):
    if user_id not in USERS:
        raise HTTPException(status_code=404, detail="No existe")
    USERS[user_id] = USERS[user_id].model_copy(update=body.model_dump())
    return USERS[user_id]


@app.delete("/v2/users/{user_id}", status_code=204, summary="Elimina usuario")
def delete_user(user_id: int):
    USERS.pop(user_id, None)


@app.get("/v2/company/{company_id}/roles/{role_id}", response_model=Rol, summary="Detalle de rol")
def get_role(company_id: int, role_id: int):
    return Rol(rolId=role_id, companyId=company_id, nombre=f"Rol {role_id}")

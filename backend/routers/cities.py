from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import User, City
from schemas import CityIn, CityOut, CityRef, AvailableCity
from auth import require_user

router = APIRouter(prefix="/api/cities", tags=["cities"])

# ── Built-in city database (latitude / longitude) ─────
CITY_DB = {
    # China
    "北京": CityRef(name="北京", latitude="39.9042", longitude="116.4074", country="中国"),
    "上海": CityRef(name="上海", latitude="31.2304", longitude="121.4737", country="中国"),
    "广州": CityRef(name="广州", latitude="23.1291", longitude="113.2644", country="中国"),
    "深圳": CityRef(name="深圳", latitude="22.5431", longitude="114.0579", country="中国"),
    "成都": CityRef(name="成都", latitude="30.5728", longitude="104.0668", country="中国"),
    "杭州": CityRef(name="杭州", latitude="30.2741", longitude="120.1551", country="中国"),
    "西安": CityRef(name="西安", latitude="34.3416", longitude="108.9398", country="中国"),
    "重庆": CityRef(name="重庆", latitude="29.4316", longitude="106.9123", country="中国"),
    "武汉": CityRef(name="武汉", latitude="30.5928", longitude="114.3055", country="中国"),
    "南京": CityRef(name="南京", latitude="32.0603", longitude="118.7969", country="中国"),
    "厦门": CityRef(name="厦门", latitude="24.4798", longitude="118.0894", country="中国"),
    "长沙": CityRef(name="长沙", latitude="28.2280", longitude="112.9388", country="中国"),
    "青岛": CityRef(name="青岛", latitude="36.0671", longitude="120.3826", country="中国"),
    "大连": CityRef(name="大连", latitude="38.9140", longitude="121.6147", country="中国"),
    "丽江": CityRef(name="丽江", latitude="26.8721", longitude="100.2299", country="中国"),
    "拉萨": CityRef(name="拉萨", latitude="29.6500", longitude="91.1000", country="中国"),
    "三亚": CityRef(name="三亚", latitude="18.2528", longitude="109.5120", country="中国"),
    "桂林": CityRef(name="桂林", latitude="25.2744", longitude="110.2990", country="中国"),
    "苏州": CityRef(name="苏州", latitude="31.2990", longitude="120.5853", country="中国"),
    "天津": CityRef(name="天津", latitude="39.3434", longitude="117.3616", country="中国"),
    "昆明": CityRef(name="昆明", latitude="25.0389", longitude="102.7183", country="中国"),
    "大理": CityRef(name="大理", latitude="25.6065", longitude="100.2676", country="中国"),
    "哈尔滨": CityRef(name="哈尔滨", latitude="45.8038", longitude="126.5350", country="中国"),
    "郑州": CityRef(name="郑州", latitude="34.7466", longitude="113.6254", country="中国"),
    "福州": CityRef(name="福州", latitude="26.0745", longitude="119.2965", country="中国"),
    # Asia
    "东京": CityRef(name="东京", latitude="35.6762", longitude="139.6503", country="日本"),
    "大阪": CityRef(name="大阪", latitude="34.6937", longitude="135.5023", country="日本"),
    "京都": CityRef(name="京都", latitude="35.0116", longitude="135.7681", country="日本"),
    "首尔": CityRef(name="首尔", latitude="37.5665", longitude="126.9780", country="韩国"),
    "曼谷": CityRef(name="曼谷", latitude="13.7563", longitude="100.5018", country="泰国"),
    "新加坡": CityRef(name="新加坡", latitude="1.3521", longitude="103.8198", country="新加坡"),
    "巴厘岛": CityRef(name="巴厘岛", latitude="-8.3405", longitude="115.0920", country="印度尼西亚"),
    "迪拜": CityRef(name="迪拜", latitude="25.2048", longitude="55.2708", country="阿联酋"),
    "台北": CityRef(name="台北", latitude="25.0330", longitude="121.5654", country="中国台湾"),
    "香港": CityRef(name="香港", latitude="22.3193", longitude="114.1694", country="中国香港"),
    "河内": CityRef(name="河内", latitude="21.0285", longitude="105.8542", country="越南"),
    "吉隆坡": CityRef(name="吉隆坡", latitude="3.1390", longitude="101.6869", country="马来西亚"),
    # Europe
    "巴黎": CityRef(name="巴黎", latitude="48.8566", longitude="2.3522", country="法国"),
    "伦敦": CityRef(name="伦敦", latitude="51.5074", longitude="-0.1278", country="英国"),
    "罗马": CityRef(name="罗马", latitude="41.9028", longitude="12.4964", country="意大利"),
    "巴塞罗那": CityRef(name="巴塞罗那", latitude="41.3851", longitude="2.1734", country="西班牙"),
    "阿姆斯特丹": CityRef(name="阿姆斯特丹", latitude="52.3676", longitude="4.9041", country="荷兰"),
    "布拉格": CityRef(name="布拉格", latitude="50.0755", longitude="14.4378", country="捷克"),
    "维也纳": CityRef(name="维也纳", latitude="48.2082", longitude="16.3738", country="奥地利"),
    "苏黎世": CityRef(name="苏黎世", latitude="47.3769", longitude="8.5417", country="瑞士"),
    "雅典": CityRef(name="雅典", latitude="37.9838", longitude="23.7275", country="希腊"),
    "莫斯科": CityRef(name="莫斯科", latitude="55.7558", longitude="37.6173", country="俄罗斯"),
    "柏林": CityRef(name="柏林", latitude="52.5200", longitude="13.4050", country="德国"),
    "里斯本": CityRef(name="里斯本", latitude="38.7223", longitude="-9.1393", country="葡萄牙"),
    # Americas
    "纽约": CityRef(name="纽约", latitude="40.7128", longitude="-74.0060", country="美国"),
    "洛杉矶": CityRef(name="洛杉矶", latitude="34.0522", longitude="-118.2437", country="美国"),
    "旧金山": CityRef(name="旧金山", latitude="37.7749", longitude="-122.4194", country="美国"),
    "温哥华": CityRef(name="温哥华", latitude="49.2827", longitude="-123.1207", country="加拿大"),
    "多伦多": CityRef(name="多伦多", latitude="43.6532", longitude="-79.3832", country="加拿大"),
    "坎昆": CityRef(name="坎昆", latitude="21.1619", longitude="-86.8515", country="墨西哥"),
    # Oceania & Others
    "悉尼": CityRef(name="悉尼", latitude="-33.8688", longitude="151.2093", country="澳大利亚"),
    "墨尔本": CityRef(name="墨尔本", latitude="-37.8136", longitude="144.9631", country="澳大利亚"),
    "奥克兰": CityRef(name="奥克兰", latitude="-36.8485", longitude="174.7633", country="新西兰"),
    "开罗": CityRef(name="开罗", latitude="30.0444", longitude="31.2357", country="埃及"),
    "伊斯坦布尔": CityRef(name="伊斯坦布尔", latitude="41.0082", longitude="28.9784", country="土耳其"),
    "内罗毕": CityRef(name="内罗毕", latitude="-1.2921", longitude="36.8219", country="肯尼亚"),
}


@router.get("/available", response_model=List[AvailableCity])
def list_available():
    return [
        AvailableCity(name=v.name, latitude=v.latitude, longitude=v.longitude, country=v.country)
        for v in CITY_DB.values()
    ]


@router.post("", response_model=CityOut)
def add_city(
    data: CityIn,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    city_ref = CITY_DB.get(data.name)
    if not city_ref:
        raise HTTPException(status_code=400, detail="不支持的城市名称")

    exists = (
        db.query(City)
        .filter(City.user_id == current_user.id, City.name == data.name, City.status == data.status)
        .first()
    )
    if exists:
        raise HTTPException(status_code=400, detail="该城市已在列表中")

    city = City(
        user_id=current_user.id,
        name=city_ref.name,
        country=city_ref.country,
        latitude=city_ref.latitude,
        longitude=city_ref.longitude,
        status=data.status,
    )
    db.add(city)
    db.commit()
    db.refresh(city)
    return city


@router.get("", response_model=List[CityOut])
def list_my_cities(
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    return db.query(City).filter(City.user_id == current_user.id).all()


@router.delete("/{city_id}")
def delete_city(
    city_id: int,
    current_user=Depends(require_user),
    db: Session = Depends(get_db),
):
    city = db.query(City).filter(City.id == city_id, City.user_id == current_user.id).first()
    if not city:
        raise HTTPException(status_code=404, detail="城市记录未找到")
    db.delete(city)
    db.commit()
    return {"message": "已删除"}

"use client";

import React, { useState, useRef } from "react";
import { toPng } from "html-to-image";
import {
  ArrowRight,
  ArrowLeft,
  Camera,
  Download,
  RotateCcw,
  Check,
  X,
  Move,
} from "lucide-react";

interface RecapItem {
  id: number;
  tag: string;
  hasCaption: boolean;
  inputLabel: string;
  placeholder: string;
  caption: string;
  imageUrl: string | null;
  posX: number; // 0 ~ 100 (%)
  posY: number; // 0 ~ 100 (%)
  scale: number; // 1 ~ 2
}

const DEFAULT_FOOTER_MESSAGE = "2026년도 고생많았어 유리야";

const INITIAL_ITEMS: RecapItem[] = [
  {
    id: 1,
    tag: "올해의 헤메코",
    hasCaption: false,
    inputLabel: "",
    placeholder: "",
    caption: "",
    imageUrl: null,
    posX: 50,
    posY: 50,
    scale: 1,
  },
  {
    id: 2,
    tag: "올해의 셀카",
    hasCaption: false,
    inputLabel: "",
    placeholder: "",
    caption: "",
    imageUrl: null,
    posX: 50,
    posY: 50,
    scale: 1,
  },
  {
    id: 3,
    tag: "올해의 거울샷",
    hasCaption: false,
    inputLabel: "",
    placeholder: "",
    caption: "",
    imageUrl: null,
    posX: 50,
    posY: 50,
    scale: 1,
  },
  {
    id: 4,
    tag: "올해의 라방",
    hasCaption: true,
    inputLabel: "날짜 / 플랫폼",
    placeholder: "예: 260407 베리즈",
    caption: "",
    imageUrl: null,
    posX: 50,
    posY: 50,
    scale: 1,
  },
  {
    id: 5,
    tag: "올해의 공연",
    hasCaption: true,
    inputLabel: "날짜 / 공연명",
    placeholder: "예: 260523 서울재즈페스티벌",
    caption: "",
    imageUrl: null,
    posX: 50,
    posY: 50,
    scale: 1,
  },
  {
    id: 6,
    tag: "올해의 컨텐츠",
    hasCaption: true,
    inputLabel: "컨텐츠명",
    placeholder: "예: 유리의 숲 / 커버곡 / 라이브 클립",
    caption: "",
    imageUrl: null,
    posX: 50,
    posY: 50,
    scale: 1,
  },
  {
    id: 7,
    tag: "올해의 앨범",
    hasCaption: true,
    inputLabel: "앨범명",
    placeholder: "예: 머무름,둘",
    caption: "",
    imageUrl: null,
    posX: 50,
    posY: 50,
    scale: 1,
  },
  {
    id: 8,
    tag: "올해의 노래",
    hasCaption: true,
    inputLabel: "곡명",
    placeholder: "예: 풀꽃",
    caption: "",
    imageUrl: null,
    posX: 50,
    posY: 50,
    scale: 1,
  },
  {
    id: 9,
    tag: "올해의 버블",
    hasCaption: true,
    inputLabel: "기억에 남는 메세지",
    placeholder: "예: 애정하는 모래씨 잘 자",
    caption: "",
    imageUrl: null,
    posX: 50,
    posY: 50,
    scale: 1,
  },
];

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val));
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(",");
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";
  const byteString = atob(parts[1] || "");
  const arrayBuffer = new ArrayBuffer(byteString.length);
  const intArray = new Uint8Array(arrayBuffer);
  for (let i = 0; i < byteString.length; i += 1) {
    intArray[i] = byteString.charCodeAt(i);
  }
  return new Blob([intArray], { type: mime });
}

async function optimizeImageFile(file: File, maxDimension = 900): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = objectUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("이미지 로드 실패"));
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("캔버스 초기화 실패");
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      if (typeof img.decode === "function") {
        try {
          await img.decode();
        } catch {
          // 디코드 예외 무시
        }
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`이미지 로드 실패: ${src}`));
    img.src = src;
  });
}

export default function HomePage() {
  const [step, setStep] = useState<"intro" | "recap">("intro");
  const [nickname, setNickname] = useState("");
  const [items, setItems] = useState<RecapItem[]>(INITIAL_ITEMS);
  const [footerNote, setFooterNote] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const dragStateRef = useRef<{
    isDragging: boolean;
    startX: number;
    startY: number;
    origPosX: number;
    origPosY: number;
  }>({
    isDragging: false,
    startX: 0,
    startY: 0,
    origPosX: 50,
    origPosY: 50,
  });

  const cardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayNickname = nickname.trim() || "모래";
  const editingItem = items.find((item) => item.id === editingId) || null;

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    setStep("recap");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleImageUpload = async (
    id: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const optimizedUrl = await optimizeImageFile(file, 900);
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                imageUrl: optimizedUrl,
                posX: 50,
                posY: 50,
                scale: 1,
              }
            : item
        )
      );
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setItems((prev) =>
            prev.map((item) =>
              item.id === id
                ? {
                    ...item,
                    imageUrl: reader.result as string,
                    posX: 50,
                    posY: 50,
                    scale: 1,
                  }
                : item
            )
          );
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateItemField = (
    id: number,
    patch: Partial<
      Pick<RecapItem, "caption" | "posX" | "posY" | "scale" | "imageUrl">
    >
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    item: RecapItem
  ) => {
    if (!item.imageUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      isDragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origPosX: item.posX,
      origPosY: item.posY,
    };
  };

  const handlePointerMove = (
    e: React.PointerEvent<HTMLDivElement>,
    item: RecapItem
  ) => {
    if (!dragStateRef.current.isDragging || !item.imageUrl) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;

    const nextX = clamp(
      Math.round(dragStateRef.current.origPosX - dx * 0.35),
      0,
      100
    );
    const nextY = clamp(
      Math.round(dragStateRef.current.origPosY - dy * 0.35),
      0,
      100
    );

    handleUpdateItemField(item.id, { posX: nextX, posY: nextY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDragging) return;
    dragStateRef.current.isDragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleReset = () => {
    setItems(INITIAL_ITEMS);
    setFooterNote("");
    setEditingId(null);
  };

  const handleDownload = async () => {
    if (!cardRef.current) return;
    let cloneContainer: HTMLDivElement | null = null;

    try {
      setIsSaving(true);
      setEditingId(null);
      await new Promise((resolve) => setTimeout(resolve, 120));

      // 원본 카드를 화면 밖 임시 컨테이너에 복제해 모든 <img>가 확실히 디코드된 상태로 캡처
      const rect = cardRef.current.getBoundingClientRect();
      cloneContainer = document.createElement("div");
      cloneContainer.style.position = "fixed";
      cloneContainer.style.left = "-99999px";
      cloneContainer.style.top = "0";
      cloneContainer.style.width = `${Math.round(rect.width)}px`;
      cloneContainer.style.backgroundColor = "#FFFFFF";
      cloneContainer.style.zIndex = "-1";

      const clonedCard = cardRef.current.cloneNode(true) as HTMLDivElement;
      clonedCard.style.width = `${Math.round(rect.width)}px`;
      clonedCard.style.boxShadow = "none";

      const clonedImgs = Array.from(clonedCard.querySelectorAll("img"));
      await Promise.all(
        clonedImgs.map(async (img) => {
          const src = img.getAttribute("src");
          if (!src) return;
          try {
            const loaded = await loadImageElement(src);
            img.src = loaded.src;
          } catch {
            // 실패 시 기존 src 유지
          }
        })
      );

      cloneContainer.appendChild(clonedCard);
      document.body.appendChild(cloneContainer);
      await new Promise((resolve) => setTimeout(resolve, 80));

      // 첫 호출 워밍업 후 실제 캡처 데이터 생성
      await toPng(clonedCard, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#FFFFFF",
      });

      const dataUrl = await toPng(clonedCard, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#FFFFFF",
      });

      const blob = dataUrlToBlob(dataUrl);
      const fileName = `2026-yuree-recap-${displayNickname}.png`;
      const ua = navigator.userAgent || "";
      const isInAppBrowser =
        /KAKAOTALK|Instagram|FBAN|FBAV|Line|NAVER/i.test(ua);
      const isMobile = /iPhone|iPad|iPod|Android/i.test(ua);

      if (isMobile && typeof navigator.share === "function") {
        const shareFile = new File([blob], fileName, { type: "image/png" });
        const shareData = { files: [shareFile], title: fileName };
        if (!navigator.canShare || navigator.canShare(shareData)) {
          try {
            await navigator.share(shareData);
            return;
          } catch (shareErr) {
            if (
              shareErr instanceof Error &&
              shareErr.name === "AbortError"
            ) {
              return;
            }
          }
        }
      }

      if (isInAppBrowser) {
        alert(
          "카카오톡·인스타그램 등 앱 내 브라우저에서는 다운로드가 제한될 수 있습니다. 우측 하단/상단 메뉴에서 'Safari 또는 Chrome으로 열기'를 선택한 뒤 저장해 주세요."
        );
      }

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = fileName;
      link.href = objectUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } catch (error) {
      console.error("이미지 저장 오류:", error);
      alert(
        "이미지 저장 중 오류가 발생했습니다. Safari 또는 Chrome 브라우저에서 다시 시도해 주세요."
      );
    } finally {
      if (cloneContainer && cloneContainer.parentNode) {
        cloneContainer.parentNode.removeChild(cloneContainer);
      }
      setIsSaving(false);
    }
  };

  // 1단계: 첫 화면 (닉네임 입력)
  if (step === "intro") {
    return (
      <main className="min-h-screen bg-[#F3F3F2] text-[#1A1A1A] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[440px] rounded-[28px] bg-[#FFFFFF] border border-[#E2E2E0] p-7 sm:p-8 shadow-[0_8px_30px_rgba(26,26,26,0.04)]">
          {/* 상단 영역: 좌측 배지+로고, 우측 투명 배경 캐릭터 일러스트 */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center rounded-full bg-[#F3F3F2] border border-[#E2E2E0] px-3.5 py-1 text-xs font-semibold tracking-wide text-[#222222] mb-4">
                <span>2026 YUREE recap</span>
              </div>

              <div className="overflow-hidden">
                <img
                  src="/choi-yu-ree-logo.png"
                  alt="최유리"
                  className="h-11 sm:h-12 w-auto object-contain -ml-3.5 scale-[1.06] origin-left invert contrast-125 select-none"
                />
              </div>
            </div>

            <div className="w-20 h-20 sm:w-21 sm:h-21 shrink-0 flex items-center justify-center pt-1">
              <img
                src="/yuree-sketch.png"
                alt="유리 일러스트"
                className="w-full h-full object-contain select-none"
              />
            </div>
          </div>

          {/* 안내 문구 */}
          <p className="mt-2 text-sm text-[#6E6E6B] leading-relaxed">
            닉네임을 입력하고 올해의 유리를 기록해 보세요.
          </p>

          {/* 닉네임 입력 영역 */}
          <form onSubmit={handleStart} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="nickname-input"
                className="block text-xs font-semibold tracking-wide text-[#222222] mb-2"
              >
                닉네임
              </label>
              <input
                id="nickname-input"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="예: 모래"
                maxLength={20}
                className="w-full rounded-2xl bg-[#F8F8F7] border border-[#DFDFDC] px-4 py-3.5 text-[15px] text-[#1A1A1A] placeholder:text-[#9E9E9A] focus:bg-[#FFFFFF] focus:border-[#222222] focus:outline-none transition-colors"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-[#7A7A76]">
                <span>결과 카드 상단에 함께 표시됩니다.</span>
                <span>{nickname.length}/20</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-[#222222] hover:bg-[#111111] active:scale-[0.99] text-white font-semibold text-[15px] py-3.5 px-5 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>덕질결산 시작하기</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* 맨 밑 옅은 @_yureehan 표기 */}
          <p className="mt-7 text-center text-xs tracking-wide text-[#A3A39E] select-none">
            @_yureehan
          </p>
        </div>
      </main>
    );
  }

  // 2단계: 9칸 덕질결산 작성 및 결과 카드 화면
  return (
    <main className="min-h-screen bg-[#F3F3F2] text-[#1A1A1A] px-3 sm:px-6 py-6 sm:py-10">
      <div className="max-w-[540px] mx-auto">
        {/* 상단 컨트롤 바 (캡처 제외) */}
        <div className="flex items-center justify-between mb-4 px-1">
          <button
            type="button"
            onClick={() => setStep("intro")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5A57] hover:text-[#1A1A1A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>닉네임 수정</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#7A7A76] hover:text-[#222222] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>초기화</span>
          </button>
        </div>

        {/* 안내 팁 (캡처 제외) */}
        <p className="text-center text-xs text-[#6E6E6B] mb-3">
          각 칸을 눌러 사진과 위치·내용을 채운 뒤 아래 버튼으로 이미지를 저장하세요.
        </p>

        {/* ========== 실제 PNG 이미지로 저장되는 결과 카드 영역 ========== */}
        <div
          ref={cardRef}
          className={`w-full bg-[#FFFFFF] border border-[#E2E2E0] rounded-[24px] px-4 sm:px-7 pt-10 sm:pt-11 pb-6 ${
            isSaving ? "shadow-none" : "shadow-[0_8px_30px_rgba(26,26,26,0.04)]"
          }`}
        >
          {/* 카드 헤더: 2026 {닉네임}'s 덕질결산 + 최유리 로고 */}
          <div className="flex flex-col items-center text-center mb-7 sm:mb-8">
            <div className="inline-flex items-center rounded-full bg-[#F3F3F2] border border-[#E2E2E0] px-3.5 py-1 text-[11px] sm:text-xs font-semibold tracking-wide text-[#222222]">
              <span>2026 {displayNickname}&apos;s 덕질결산</span>
            </div>

            <div className="mt-3 flex justify-center">
              <img
                src="/choi-yu-ree-logo.png"
                alt="최유리"
                className="h-10 sm:h-12 w-auto object-contain invert contrast-125 select-none"
              />
            </div>
          </div>

          {/* 3x3 (9칸) 그리드 */}
          <div className="grid grid-cols-3 gap-x-2.5 sm:gap-x-3.5 gap-y-4 sm:gap-y-5">
            {items.map((item) => (
              <div
                key={item.id}
                onClick={() => setEditingId(item.id)}
                className="group cursor-pointer flex flex-col items-center text-center"
              >
                {/* 정사각형 사진 프레임 + 하단 겹치는 알약 태그 */}
                <div className="relative w-full pb-2.5">
                  <div className="aspect-square w-full rounded-[14px] sm:rounded-[16px] bg-[#F5F5F4] border border-[#E4E4E1] overflow-hidden flex items-center justify-center relative group-hover:border-[#222222] transition-colors">
                    {item.imageUrl ? (
                      <>
                        <img
                          src={item.imageUrl}
                          alt={item.tag}
                          style={{
                            objectPosition: `${item.posX}% ${item.posY}%`,
                            transform: `scale(${item.scale})`,
                            transformOrigin: `${item.posX}% ${item.posY}%`,
                          }}
                          className="w-full h-full object-cover transition-transform duration-75"
                        />
                        {!isSaving && (
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                            <span className="opacity-0 group-hover:opacity-100 bg-white/90 text-[#1A1A1A] text-[10px] font-medium px-2 py-1 rounded-full shadow-sm">
                              수정
                            </span>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-[#A3A39E] group-hover:text-[#222222] transition-colors p-2">
                        <Camera className="w-4 h-4 sm:w-5 sm:h-5 stroke-[1.6]" />
                        {!isSaving && (
                          <span className="mt-1 text-[9px] sm:text-[10px] font-medium">
                            사진 추가
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 하단 중앙 알약(Pill) 태그 */}
                  <div className="absolute bottom-0 inset-x-0 z-10 flex justify-center pointer-events-none">
                    <div className="rounded-full bg-[#FFFFFF] border border-[#222222] px-2.5 sm:px-3 py-[2px] text-[9px] sm:text-[10.5px] font-semibold text-[#1A1A1A] whitespace-nowrap leading-tight">
                      {item.tag}
                    </div>
                  </div>
                </div>

                {/* 내용 입력 항목(hasCaption: true)일 때만 각 항목별 안내 라벨 또는 입력된 내용 표시 */}
                {item.hasCaption && (
                  <p className="mt-1 w-full px-0.5 text-[10.5px] sm:text-xs font-medium text-[#222222] leading-snug line-clamp-2 min-h-[1.4em]">
                    {item.caption ? (
                      item.caption
                    ) : !isSaving ? (
                      <span className="text-[#B5B5B0]">{item.inputLabel}</span>
                    ) : (
                      ""
                    )}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* 카드 하단 푸터 (한 줄 소감 + @_yureehan) */}
          <div className="mt-6 pt-3.5 border-t border-[#ECECEA] flex items-center justify-between gap-3 text-[10px] sm:text-[11px] text-[#7A7A76]">
            <p className="truncate">
              {footerNote.trim() || DEFAULT_FOOTER_MESSAGE}
            </p>
            <span className="shrink-0 font-medium text-[#9A9A95]">
              @_yureehan
            </span>
          </div>
        </div>
        {/* ========== 결과 카드 영역 끝 ========== */}

        {/* 하단 한 줄 소감 입력 & 저장 버튼 영역 (캡처 제외) */}
        <div className="mt-4 bg-[#FFFFFF] border border-[#E2E2E0] rounded-[20px] p-4 space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#4A4A47] mb-1.5">
              하단 한 줄 메시지 (선택)
            </label>
            <input
              type="text"
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              placeholder={`예: ${DEFAULT_FOOTER_MESSAGE}`}
              maxLength={40}
              className="w-full rounded-xl bg-[#F8F8F7] border border-[#DFDFDC] px-3.5 py-2.5 text-xs sm:text-sm text-[#1A1A1A] placeholder:text-[#9E9E9A] focus:bg-[#FFFFFF] focus:border-[#222222] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isSaving}
            className="w-full rounded-xl bg-[#222222] hover:bg-[#111111] disabled:bg-[#7A7A76] active:scale-[0.99] text-white font-semibold text-sm py-3.5 px-5 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isSaving ? "이미지 생성 중..." : "결산 이미지 저장하기"}</span>
          </button>

          <p className="text-center text-[11px] text-[#8A8A85]">
            저장 안 될 시 Safari·Chrome 등 외부 브라우저로 열어 저장해 주세요.
          </p>
        </div>
      </div>

      {/* 각 칸 클릭 시 열리는 편집 모달 */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setEditingId(null)}
        >
          <div
            className="w-full sm:max-w-[380px] max-h-[90vh] overflow-y-auto bg-[#FFFFFF] rounded-t-[26px] sm:rounded-[24px] border border-[#E2E2E0] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="text-base font-bold text-[#1A1A1A]">
                #{editingItem.id} {editingItem.tag}
              </div>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="p-1 rounded-full text-[#7A7A76] hover:bg-[#F3F3F2] hover:text-[#1A1A1A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* 사진 선택 및 드래그 위치 조정 영역 */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#222222]">
                    사진 선택
                  </label>
                  {editingItem.imageUrl && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-medium text-[#222222] underline cursor-pointer"
                      >
                        사진 변경
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateItemField(editingItem.id, {
                            imageUrl: null,
                            posX: 50,
                            posY: 50,
                            scale: 1,
                          })
                        }
                        className="text-[11px] text-[#7A7A76] hover:text-[#222222] underline cursor-pointer"
                      >
                        삭제
                      </button>
                    </div>
                  )}
                </div>

                {editingItem.imageUrl ? (
                  <div>
                    <div
                      onPointerDown={(e) => handlePointerDown(e, editingItem)}
                      onPointerMove={(e) => handlePointerMove(e, editingItem)}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className="aspect-square w-52 mx-auto rounded-2xl bg-[#F5F5F4] border border-[#222222] overflow-hidden relative cursor-grab active:cursor-grabbing touch-none select-none"
                    >
                      <img
                        src={editingItem.imageUrl}
                        alt="위치 조정 미리보기"
                        draggable={false}
                        style={{
                          objectPosition: `${editingItem.posX}% ${editingItem.posY}%`,
                          transform: `scale(${editingItem.scale})`,
                          transformOrigin: `${editingItem.posX}% ${editingItem.posY}%`,
                        }}
                        className="w-full h-full object-cover pointer-events-none"
                      />
                      <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-black/65 text-white text-[10px] px-2.5 py-0.5 whitespace-nowrap">
                        <Move className="w-3 h-3" />
                        <span>드래그해서 위치 이동</span>
                      </div>
                    </div>

                    <div className="mt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateItemField(editingItem.id, {
                            posX: 50,
                            posY: 50,
                            scale: 1,
                          })
                        }
                        className="text-[11px] text-[#7A7A76] hover:text-[#222222] underline cursor-pointer"
                      >
                        위치 초기화
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center w-full h-40 rounded-2xl bg-[#F8F8F7] border border-dashed border-[#CFCFCB] hover:border-[#222222] cursor-pointer transition-colors"
                  >
                    <Camera className="w-6 h-6 mb-1 text-[#7A7A76]" />
                    <span className="text-xs font-medium text-[#7A7A76]">
                      클릭해서 갤러리/파일에서 사진 선택
                    </span>
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(editingItem.id, e)}
                  className="hidden"
                />
              </div>

              {/* 내용 입력이 있는 태그일 때만 입력 필드 노출 */}
              {editingItem.hasCaption && (
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1.5">
                    {editingItem.inputLabel}
                  </label>
                  <input
                    type="text"
                    value={editingItem.caption}
                    onChange={(e) =>
                      handleUpdateItemField(editingItem.id, {
                        caption: e.target.value,
                      })
                    }
                    placeholder={editingItem.placeholder}
                    maxLength={28}
                    className="w-full rounded-xl bg-[#F8F8F7] border border-[#DFDFDC] px-3.5 py-2.5 text-sm text-[#1A1A1A] placeholder:text-[#9E9E9A] focus:bg-[#FFFFFF] focus:border-[#222222] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="w-full rounded-xl bg-[#222222] hover:bg-[#111111] text-white font-semibold text-sm py-3 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>완료</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
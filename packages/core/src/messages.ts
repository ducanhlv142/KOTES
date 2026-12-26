// Dịch câu báo lỗi, báo xong do máy chủ và bộ kiểm dữ liệu sinh ra (viết bằng tiếng Việt trong code)
// sang ngôn ngữ người dùng ngay trước khi trả về. Câu có phần thay đổi thì khớp bằng mẫu {…}.

import type { Locale } from "./i18n";

type Row = [vi: string, en: string, zh: string, ja: string, ko: string];

export const SERVER_MESSAGES: Row[] = [
  // Sự kiện
  ["Cần tiêu đề", "Enter a name", "请填写名称", "名前を入力してください", "이름을 입력하세요"],
  [
    "Giờ nhắc dạng HH:MM",
    "Use the HH:MM time format",
    "时间格式为 HH:MM",
    "時刻は HH:MM 形式で入力してください",
    "시간은 HH:MM 형식으로 입력하세요",
  ],
  [
    "Màu dạng #RRGGBB",
    "Use a #RRGGBB color",
    "颜色格式为 #RRGGBB",
    "色は #RRGGBB 形式で入力してください",
    "색상은 #RRGGBB 형식으로 입력하세요",
  ],
  [
    "Có hai lời nhắc trùng ngày và giờ",
    "Two reminders have the same day and time",
    "有两个提醒的日期和时间相同",
    "同じ日時の通知が2つあります",
    "날짜와 시간이 같은 알림이 두 개 있습니다",
  ],
  [
    "Sự kiện một lần cần có năm",
    "A one-time event needs a year",
    "一次性事件需要填写年份",
    "1回だけの予定には年が必要です",
    "한 번뿐인 일정에는 연도가 필요합니다",
  ],
  [
    "Tháng nhuận chỉ áp dụng cho lịch âm",
    "Leap months only exist in the lunar calendar",
    "只有农历才有闰月",
    "閏月は旧暦だけにあります",
    "윤달은 음력에만 있습니다",
  ],
  [
    "Ngày âm lịch tối đa là 30",
    "Lunar months have at most 30 days",
    "农历每月最多30天",
    "旧暦の月は最大30日です",
    "음력 한 달은 최대 30일입니다",
  ],
  [
    "Sự kiện hằng tháng không gắn với tháng nhuận",
    "A monthly event can't be tied to a leap month",
    "每月重复的事件不能指定闰月",
    "毎月の予定に閏月は指定できません",
    "매월 반복되는 일정에는 윤달을 지정할 수 없습니다",
  ],
  [
    "Cần năm để xác định tháng nhuận",
    "Enter a year to work out the leap month",
    "需要年份才能确定闰月",
    "閏月を決めるには年が必要です",
    "윤달을 정하려면 연도가 필요합니다",
  ],
  [
    "Tháng {m} nhuận năm {y} âm lịch chỉ có {n} ngày",
    "Leap lunar month {m} of {y} has only {n} days",
    "农历{y}年闰{m}月只有{n}天",
    "旧暦{y}年閏{m}月は{n}日までです",
    "음력 {y}년 윤{m}월은 {n}일까지입니다",
  ],
  [
    "Tháng {m} năm {y} âm lịch chỉ có {n} ngày",
    "Lunar month {m} of {y} has only {n} days",
    "农历{y}年{m}月只有{n}天",
    "旧暦{y}年{m}月は{n}日までです",
    "음력 {y}년 {m}월은 {n}일까지입니다",
  ],
  [
    "Tháng {m} chỉ có {n} ngày",
    "Month {m} has only {n} days",
    "{m}月只有{n}天",
    "{m}月は{n}日までです",
    "{m}월은 {n}일까지입니다",
  ],
  [
    "Năm {y} nhuận tháng {l}, không phải tháng {m}",
    "The leap month of {y} is month {l}, not month {m}",
    "{y}年闰{l}月，不是闰{m}月",
    "{y}年の閏月は{l}月で、{m}月ではありません",
    "{y}년의 윤달은 {l}월이며 {m}월이 아닙니다",
  ],
  [
    "Năm {y} không có tháng nhuận",
    "{y} has no leap month",
    "{y}年没有闰月",
    "{y}年に閏月はありません",
    "{y}년에는 윤달이 없습니다",
  ],
  [
    "Kiểm tra lại các trường được đánh dấu.",
    "Check the highlighted fields.",
    "请检查标出的内容。",
    "印のついた項目を確認してください。",
    "표시된 항목을 확인하세요.",
  ],
  [
    "Không lưu được sự kiện. Thử lại sau.",
    "The event couldn't be saved. Try again later.",
    "无法保存事件，请稍后再试。",
    "予定を保存できませんでした。しばらくしてからもう一度お試しください。",
    "일정을 저장하지 못했습니다. 나중에 다시 시도하세요.",
  ],
  [
    "Không lưu được. Thử lại sau.",
    "Couldn't save. Try again later.",
    "无法保存，请稍后再试。",
    "保存できませんでした。しばらくしてからもう一度お試しください。",
    "저장하지 못했습니다. 나중에 다시 시도하세요.",
  ],
  [
    "Không tìm thấy sự kiện",
    "Event not found",
    "找不到事件",
    "予定が見つかりません",
    "일정을 찾을 수 없습니다",
  ],
  [
    "Không có quyền chuyển sang nhóm này",
    "You can't move it to this group",
    "你没有权限移到此群组",
    "このグループへ移す権限がありません",
    "이 그룹으로 옮길 권한이 없습니다",
  ],
  [
    "Không có quyền sửa sự kiện này",
    "You can't edit this event",
    "你没有权限编辑此事件",
    "この予定を編集する権限がありません",
    "이 일정을 수정할 권한이 없습니다",
  ],
  [
    "Không có quyền thêm vào nhóm này",
    "You can't add to this group",
    "你没有权限添加到此群组",
    "このグループに追加する権限がありません",
    "이 그룹에 추가할 권한이 없습니다",
  ],
  [
    "Không có quyền xóa sự kiện này",
    "You can't delete this event",
    "你没有权限删除此事件",
    "この予定を削除する権限がありません",
    "이 일정을 삭제할 권한이 없습니다",
  ],
  [
    "Không tìm thấy lời nhắc",
    "Reminder not found",
    "找不到提醒",
    "通知が見つかりません",
    "알림을 찾을 수 없습니다",
  ],
  // Người thân
  [
    "Năm mất đang trước năm sinh",
    "The year of death is before the year of birth",
    "去世年份早于出生年份",
    "没年が生年より前になっています",
    "사망 연도가 출생 연도보다 빠릅니다",
  ],
  [
    "Người này không thể vừa là tổ tiên vừa là con cháu của nhau",
    "Someone can't be both an ancestor and a descendant of the same person",
    "同一个人不能既是祖先又是后代",
    "同じ人を先祖と子孫の両方にはできません",
    "한 사람이 조상이면서 동시에 후손일 수는 없습니다",
  ],
  [
    "{name} đã có cha mẹ khác trong gia phả",
    "{name} already has another parent in this tree",
    "{name} 在家谱中已有其他父母",
    "{name} にはすでに別の親が登録されています",
    "{name}님은 이미 다른 부모가 등록되어 있습니다",
  ],
  [
    "Không có quyền thêm vào gia phả nhóm này",
    "You can't add to this group's family tree",
    "你没有权限添加到此群组的家谱",
    "このグループの家系図に追加する権限がありません",
    "이 그룹의 가계도에 추가할 권한이 없습니다",
  ],
  [
    "Không thể tự làm cha/mẹ/vợ chồng của chính mình",
    "Someone can't be their own parent or spouse",
    "不能把自己设为自己的父母或配偶",
    "自分自身を親や配偶者にはできません",
    "자기 자신을 부모나 배우자로 지정할 수 없습니다",
  ],
  [
    "Người thân được chọn phải thuộc cùng gia phả",
    "The relatives you pick must be in the same family tree",
    "所选亲人必须在同一家谱中",
    "選ぶ家族は同じ家系図にいる必要があります",
    "선택한 가족은 같은 가계도에 있어야 합니다",
  ],
  [
    "Không tìm thấy người này",
    "Person not found",
    "找不到此人",
    "この人が見つかりません",
    "이 사람을 찾을 수 없습니다",
  ],
  ["Cần họ tên", "Enter a full name", "请填写姓名", "氏名を入力してください", "이름을 입력하세요"],
  ["Ngày sinh", "Birth date", "生日", "生年月日", "생일"],
  ["Ngày mất", "Date of death", "忌日", "命日", "기일"],
  [
    "cần cả ngày và tháng",
    "enter both day and month",
    "需要同时填写月和日",
    "月と日の両方が必要です",
    "월과 일을 모두 입력하세요",
  ],
  [
    "Cha và mẹ phải là hai người khác nhau",
    "Father and mother must be two different people",
    "父亲和母亲必须是不同的人",
    "父と母には別の人を選んでください",
    "아버지와 어머니는 서로 다른 사람이어야 합니다",
  ],
  [
    "Không tìm thấy người liên quan",
    "That person couldn't be found",
    "找不到相关的人",
    "関連する人が見つかりません",
    "관련된 사람을 찾을 수 없습니다",
  ],
  // Gia đình
  [
    "Cần tên nhóm",
    "Enter a group name",
    "请填写群组名称",
    "グループ名を入力してください",
    "그룹 이름을 입력하세요",
  ],
  [
    "Email không hợp lệ",
    "That email address isn't valid",
    "电子邮箱无效",
    "メールアドレスが正しくありません",
    "이메일 주소가 올바르지 않습니다",
  ],
  [
    "Đã tạo nhóm.",
    "Group created.",
    "群组已创建。",
    "グループを作成しました。",
    "그룹을 만들었습니다.",
  ],
  [
    "Đã gửi lời mời tới {email}.",
    "Invitation sent to {email}.",
    "已向 {email} 发送邀请。",
    "{email} に招待を送りました。",
    "{email}(으)로 초대를 보냈습니다.",
  ],
  [
    "Gửi link này cho người thân (hạn 7 ngày).",
    "Send this link to your relative (valid for 7 days).",
    "把此链接发给家人（7天内有效）。",
    "このリンクを家族に送ってください（7日間有効）。",
    "이 링크를 가족에게 보내세요(7일간 유효).",
  ],
  [
    "Có lỗi xảy ra, thử lại sau.",
    "Something went wrong. Try again later.",
    "出错了，请稍后再试。",
    "エラーが発生しました。しばらくしてからもう一度お試しください。",
    "문제가 발생했습니다. 나중에 다시 시도하세요.",
  ],
  [
    "Link mời đã hết hạn. Nhờ chủ nhóm gửi link mới.",
    "This invitation has expired. Ask the group owner for a new link.",
    "邀请链接已过期，请群主重新发送。",
    "招待リンクの期限が切れています。オーナーに新しいリンクを頼んでください。",
    "초대 링크가 만료되었습니다. 그룹 소유자에게 새 링크를 요청하세요.",
  ],
  [
    "Link này dành cho {email}. Hãy đăng nhập bằng email đó.",
    "This link is for {email}. Sign in with that address.",
    "此链接仅供 {email} 使用，请用该邮箱登录。",
    "このリンクは {email} 専用です。そのメールアドレスでログインしてください。",
    "이 링크는 {email} 전용입니다. 해당 이메일로 로그인하세요.",
  ],
  [
    "Người này không còn trong nhóm.",
    "This person is no longer in the group.",
    "此人已不在群组中。",
    "この人はもうグループにいません。",
    "이 사람은 더 이상 그룹에 없습니다.",
  ],
  [
    "Nhóm cần ít nhất một chủ nhóm. Hãy giao quyền chủ nhóm cho người khác trước.",
    "A group needs at least one owner. Make someone else an owner first.",
    "群组至少需要一位群主，请先指定其他群主。",
    "グループには少なくとも1人のオーナーが必要です。先に別の人をオーナーにしてください。",
    "그룹에는 소유자가 한 명 이상 필요합니다. 먼저 다른 사람을 소유자로 지정하세요.",
  ],
  [
    "Không tìm thấy nhóm",
    "Group not found",
    "找不到群组",
    "グループが見つかりません",
    "그룹을 찾을 수 없습니다",
  ],
  [
    "Chỉ chủ nhóm làm được việc này",
    "Only a group owner can do this",
    "只有群主可以执行此操作",
    "この操作はオーナーだけができます",
    "그룹 소유자만 할 수 있습니다",
  ],
  [
    "Mời làm thành viên trước, sau đó mới giao quyền chủ nhóm.",
    "Invite them as a member first, then make them an owner.",
    "请先邀请为成员，再指定为群主。",
    "先にメンバーとして招待してから、オーナーにしてください。",
    "먼저 구성원으로 초대한 뒤 소유자로 지정하세요.",
  ],
  [
    "Link mời không còn hiệu lực",
    "This invitation is no longer valid",
    "邀请链接已失效",
    "この招待リンクは無効です",
    "초대 링크가 더 이상 유효하지 않습니다",
  ],
  [
    "Chỉ phân công được cho sự kiện của nhóm gia đình",
    "Tasks can only be assigned on a family group's events",
    "只有家庭群组的事件才能分工",
    "担当を決められるのは家族グループの予定だけです",
    "가족 그룹의 일정에만 담당자를 정할 수 있습니다",
  ],
  [
    "Người được giao không ở trong nhóm",
    "The assignee isn't in the group",
    "被指派的人不在群组中",
    "担当者がグループにいません",
    "담당자가 그룹에 없습니다",
  ],
  [
    "Không tìm thấy việc",
    "Task not found",
    "找不到任务",
    "やることが見つかりません",
    "할 일을 찾을 수 없습니다",
  ],
  // Tệp, ảnh, AI, huyền học
  [
    "Chưa chọn file",
    "Choose a file first",
    "请先选择文件",
    "ファイルを選んでください",
    "파일을 선택하세요",
  ],
  [
    "File lớn hơn 2 MB",
    "The file is larger than 2 MB",
    "文件超过 2 MB",
    "ファイルが 2 MB を超えています",
    "파일이 2MB보다 큽니다",
  ],
  [
    "Thiếu cột bắt buộc: title, day, month",
    "Missing required columns: title, day, month",
    "缺少必需的列：title、day、month",
    "必須の列がありません：title、day、month",
    "필수 열이 없습니다: title, day, month",
  ],
  [
    "File không phải JSON hợp lệ",
    "The file isn't valid JSON",
    "文件不是有效的 JSON",
    "ファイルが正しい JSON ではありません",
    "파일이 올바른 JSON이 아닙니다",
  ],
  [
    "Không phải file xuất từ KOTES (format: kotes, version: 1)",
    "This file wasn't exported from KOTES (format: kotes, version: 1)",
    "不是从 KOTES 导出的文件（format: kotes, version: 1）",
    "KOTES から書き出したファイルではありません（format: kotes, version: 1）",
    "KOTES에서 내보낸 파일이 아닙니다(format: kotes, version: 1)",
  ],
  [
    "Chưa chọn ảnh",
    "Choose a photo first",
    "请先选择图片",
    "画像を選んでください",
    "사진을 선택하세요",
  ],
  [
    "Cần chọn ảnh",
    "Choose a photo first",
    "请先选择图片",
    "画像を選んでください",
    "사진을 선택하세요",
  ],
  [
    "Chỉ nhận ảnh JPG, PNG, WEBP hoặc GIF",
    "Only JPG, PNG, WEBP or GIF images are accepted",
    "仅支持 JPG、PNG、WEBP 或 GIF 图片",
    "JPG、PNG、WEBP、GIF の画像だけ使えます",
    "JPG, PNG, WEBP, GIF 이미지만 사용할 수 있습니다",
  ],
  [
    "Ảnh lớn hơn 5 MB, hãy chụp lại hoặc giảm kích thước",
    "The photo is larger than 5 MB. Retake it or make it smaller",
    "图片超过 5 MB，请重拍或压缩",
    "画像が 5 MB を超えています。撮り直すか小さくしてください",
    "사진이 5MB보다 큽니다. 다시 찍거나 크기를 줄이세요",
  ],
  [
    "Ảnh lớn hơn 5 MB",
    "The photo is larger than 5 MB",
    "图片超过 5 MB",
    "画像が 5 MB を超えています",
    "사진이 5MB보다 큽니다",
  ],
  [
    "Bạn đã tắt AI trong Cài đặt.",
    "You've turned AI off in Settings.",
    "你已在设置中关闭 AI。",
    "設定で AI がオフになっています。",
    "설정에서 AI를 껐습니다.",
  ],
  [
    "Dịch vụ AI đang quá tải, thử lại sau ít phút",
    "The AI service is busy. Try again in a few minutes",
    "AI 服务繁忙，请几分钟后再试",
    "AI サービスが混み合っています。数分後にもう一度お試しください",
    "AI 서비스가 혼잡합니다. 몇 분 뒤 다시 시도하세요",
  ],
  [
    "Trợ lý cần quá nhiều bước, hãy hỏi cụ thể hơn.",
    "That took too many steps. Try a more specific question.",
    "步骤过多，请问得更具体一些。",
    "手順が多すぎます。もう少し具体的に聞いてください。",
    "단계가 너무 많습니다. 더 구체적으로 질문하세요.",
  ],
  [
    "KOTES không đưa ra số lô đề, xổ số hay cá cược.",
    "KOTES doesn't give lottery or betting numbers.",
    "KOTES 不提供彩票或博彩号码。",
    "KOTES は宝くじや賭けの番号を出しません。",
    "KOTES는 복권이나 도박 번호를 제공하지 않습니다.",
  ],
  [
    "Chỉ chia sẻ được kết quả rút bài, gieo quẻ",
    "Only card draws and castings can be shared",
    "只能分享抽牌和起卦结果",
    "共有できるのはカードと卦の結果だけです",
    "카드 뽑기와 점괘 결과만 공유할 수 있습니다",
  ],
  [
    "Hệ bói không còn",
    "This method is no longer available",
    "此占卜方式已不可用",
    "この占いはもう利用できません",
    "이 점술은 더 이상 제공되지 않습니다",
  ],
  [
    "Không có hệ bói này",
    "This method doesn't exist",
    "没有此占卜方式",
    "この占いはありません",
    "없는 점술입니다",
  ],
  ["Không có mục này", "Entry not found", "没有此条目", "この項目はありません", "없는 항목입니다"],
  [
    "Không tìm thấy lần xem này",
    "Reading not found",
    "找不到此次记录",
    "この結果が見つかりません",
    "이 결과를 찾을 수 없습니다",
  ],
  // Chung
  [
    "Body phải là JSON",
    "The request body must be JSON",
    "请求内容必须是 JSON",
    "リクエスト本文は JSON である必要があります",
    "요청 본문은 JSON이어야 합니다",
  ],
  [
    "Dữ liệu gửi lên không hợp lệ",
    "The data sent isn't valid",
    "提交的数据无效",
    "送信されたデータが正しくありません",
    "보낸 데이터가 올바르지 않습니다",
  ],
  [
    "Dữ liệu không hợp lệ",
    "That value isn't valid",
    "数据无效",
    "値が正しくありません",
    "올바르지 않은 값입니다",
  ],
  ["Không tìm thấy", "Not found", "未找到", "見つかりません", "찾을 수 없습니다"],
  [
    "Không có quyền",
    "You don't have permission",
    "没有权限",
    "権限がありません",
    "권한이 없습니다",
  ],
  [
    "Chưa đăng nhập",
    "You're not signed in",
    "尚未登录",
    "ログインしていません",
    "로그인하지 않았습니다",
  ],
  [
    "Token không hợp lệ hoặc đã bị thu hồi",
    "This connection was revoked. Sign in again",
    "连接已失效，请重新登录",
    "接続が無効になりました。もう一度ログインしてください",
    "연결이 해제되었습니다. 다시 로그인하세요",
  ],
  [
    "Chưa có AI. Vào Cài đặt, mục AI để đăng nhập.",
    "No AI yet. Go to Settings, AI to sign in.",
    "还没有 AI。请到设置的 AI 部分登录。",
    "AI がまだありません。設定の AI からログインしてください。",
    "아직 AI가 없습니다. 설정의 AI에서 로그인하세요.",
  ],
  [
    "Vào Cài đặt, mục AI để đăng nhập AI của bạn.",
    "Go to Settings, AI to sign in to your AI.",
    "请到设置的 AI 部分登录你的 AI。",
    "設定の AI から自分の AI にログインしてください。",
    "설정의 AI에서 내 AI에 로그인하세요.",
  ],
  [
    "Khoá không đúng dạng.",
    "That doesn't look like a key.",
    "密钥格式不正确。",
    "キーの形式が正しくありません。",
    "키 형식이 올바르지 않습니다.",
  ],
  [
    "Khoá này không dùng được. Kiểm tra lại đã chép đủ chưa.",
    "That key doesn't work. Check that you copied all of it.",
    "此密钥无法使用，请检查是否完整复制。",
    "このキーは使えません。全部コピーできているか確認してください。",
    "이 키를 쓸 수 없습니다. 전부 복사했는지 확인하세요.",
  ],
  [
    "{name} không nhận đăng nhập nữa. Vào Cài đặt, mục AI để nối lại.",
    "{name} no longer accepts this sign-in. Reconnect under Settings, AI.",
    "{name} 不再接受此登录。请到设置的 AI 部分重新连接。",
    "{name} のログインが無効になりました。設定の AI から接続し直してください。",
    "{name} 로그인이 더 이상 유효하지 않습니다. 설정의 AI에서 다시 연결하세요.",
  ],
  [
    "Tài khoản {name} đã hết tiền hoặc hết hạn mức.",
    "Your {name} account is out of credit or over its limit.",
    "{name} 账号余额不足或已超限额。",
    "{name} アカウントの残高か利用枠がなくなりました。",
    "{name} 계정의 잔액이나 한도가 다 되었습니다.",
  ],
  [
    "{name} báo đã dùng nhiều quá, thử lại sau ít phút.",
    "{name} says there were too many requests. Try again in a few minutes.",
    "{name} 提示请求过多，请几分钟后再试。",
    "{name} の利用回数が多すぎます。数分後にお試しください。",
    "{name} 요청이 너무 많습니다. 몇 분 뒤 다시 시도하세요.",
  ],
  [
    "Không kết nối được {name}",
    "Couldn't reach {name}",
    "无法连接 {name}",
    "{name} に接続できませんでした",
    "{name}에 연결하지 못했습니다",
  ],
  [
    "{name} phản hồi quá lâu",
    "{name} took too long to reply",
    "{name} 响应超时",
    "{name} の応答に時間がかかりすぎました",
    "{name} 응답이 너무 오래 걸렸습니다",
  ],
  [
    "Gói ChatGPT của bạn đã hết lượt lúc này. Xem lượt dùng trong ChatGPT.",
    "Your ChatGPT plan has no usage left right now. Check your usage in ChatGPT.",
    "你的 ChatGPT 套餐目前用量已尽，请在 ChatGPT 中查看用量。",
    "ChatGPT プランの利用枠を使い切りました。ChatGPT で使用量を確認してください。",
    "지금은 ChatGPT 요금제 사용량이 다 되었습니다. ChatGPT에서 사용량을 확인하세요.",
  ],
  [
    "Tài khoản ChatGPT này chưa có gói Plus hoặc Pro nên chưa dùng được ở đây.",
    "This ChatGPT account has no Plus or Pro plan, so it can't be used here.",
    "此 ChatGPT 账号没有 Plus 或 Pro 套餐，无法在此使用。",
    "この ChatGPT アカウントは Plus / Pro プランではないため使えません。",
    "이 ChatGPT 계정에는 Plus나 Pro 요금제가 없어 여기서 쓸 수 없습니다.",
  ],
  [
    "AI không trả về đúng định dạng",
    "The AI's reply wasn't in the expected form. Try again",
    "AI 返回的格式不正确，请重试",
    "AI の返答の形式が正しくありません。もう一度お試しください",
    "AI 응답 형식이 올바르지 않습니다. 다시 시도하세요",
  ],
  [
    "ChatGPT ngắt giữa chừng, thử lại",
    "ChatGPT stopped partway. Try again",
    "ChatGPT 中途中断，请重试",
    "ChatGPT が途中で切れました。もう一度お試しください",
    "ChatGPT가 도중에 끊겼습니다. 다시 시도하세요",
  ],
  [
    "ChatGPT không trả lời được, thử lại",
    "ChatGPT couldn't answer. Try again",
    "ChatGPT 无法回答，请重试",
    "ChatGPT が回答できませんでした。もう一度お試しください",
    "ChatGPT가 답하지 못했습니다. 다시 시도하세요",
  ],
  [
    "Dịch vụ AI lỗi, thử lại sau ít phút",
    "The AI service had an error. Try again in a few minutes",
    "AI 服务出错，请几分钟后再试",
    "AI サービスでエラーが起きました。数分後にお試しください",
    "AI 서비스 오류입니다. 몇 분 뒤 다시 시도하세요",
  ],
  [
    "AI phản hồi quá lâu",
    "The AI took too long to reply",
    "AI 响应超时",
    "AI の応答に時間がかかりすぎました",
    "AI 응답이 너무 오래 걸렸습니다",
  ],
  [
    "Không kết nối được dịch vụ AI",
    "Couldn't reach the AI service",
    "无法连接 AI 服务",
    "AI サービスに接続できませんでした",
    "AI 서비스에 연결하지 못했습니다",
  ],
  ["Lỗi máy chủ", "Server error", "服务器错误", "サーバーエラー", "서버 오류"],
];

const COLUMN: Record<Locale, number> = { vi: 0, en: 1, zh: 2, ja: 3, ko: 4 };

const exact = new Map(SERVER_MESSAGES.filter((r) => !r[0].includes("{")).map((r) => [r[0], r]));
const patterns = SERVER_MESSAGES.filter((r) => r[0].includes("{")).map((row) => {
  const names: string[] = [];
  const source = row[0]
    .replace(/[.*+?^$()|[\]\\]/g, "\\$&")
    .replace(/\{(\w+)\}/g, (_, n: string) => {
      names.push(n);
      return "(.+?)";
    });
  return { re: new RegExp(`^${source}$`), names, row };
});

/** Câu mặc định của Zod ("Too big: expected…") không dành cho người dùng: thay bằng câu chung. */
const ZOD_DEFAULT = /^(Invalid|Too (big|small)|Expected|Required|Unrecognized)\b/;

export function translateMessage(locale: Locale, message: string): string {
  // Lỗi ngày của người thân có tên trường đứng trước: dịch riêng hai phần.
  const prefixed = /^(Ngày sinh|Ngày mất|[A-Za-z.]+): (.+)$/.exec(message);
  if (prefixed)
    return `${translateMessage(locale, prefixed[1])}: ${translateMessage(locale, prefixed[2])}`;
  if (ZOD_DEFAULT.test(message)) message = "Dữ liệu không hợp lệ";
  const col = COLUMN[locale];
  if (col === 0) return message;
  const hit = exact.get(message);
  if (hit) return hit[col];
  for (const { re, names, row } of patterns) {
    const m = re.exec(message);
    if (m)
      return row[col].replace(/\{(\w+)\}/g, (all, n: string) => m[names.indexOf(n) + 1] ?? all);
  }
  return message;
}

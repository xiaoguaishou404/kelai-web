from gen_common import *


def p01():
    els = [
        IMG("/Users/sls/Desktop/kelai-web/design-assets/kelai-deck/cover-hero.png", 0, 0, 1280, 720),
        R(0, 0, 1280, 720, "#0B1524CC"),
        T(72, 62, 420, 22, "COLASOFT · 科来", 12, WHITE, True),
        R(72, 220, 64, 4, ACCENT),
        T(72, 244, 760, 56, "岗位标准到教学评价", 38, WHITE, True, line=125),
        T(72, 322, 760, 56, "一条可运行的转化链", 38, WHITE, True, line=125),
        T(74, 400, 680, 28, "科来产教融合平台｜职业院校网络技术类专业｜2026", 15, PALE2),
        T(74, 444, 680, 22, "今天只回答一个问题：这条链是否成立。", 12.5, DARK_MUTED),
        T(72, 648, 760, 20, "科来网络技术股份有限公司", 11, DARK_MUTED),
    ]
    return page(1, "岗位标准到教学评价：一条可运行的转化链", "cover",
                "cover_full_image_overlay", DARK, els,
                "封面。标题、副标题、适用对象与本次汇报的唯一问题。",
                ["abstract blue network globe light trails"])


def p02():
    els = HF("01 / 为什么现在", "三层缺口：200 万对 2—3 万，91.3% 对 52.4%",
             "数量、经验、培养三层叠加，缺口不是靠扩招能填平的。", title_size=26)
    stats = [("200 万", "2025 年缺口"), ("327 万", "2027 年预计"), ("32 万", "持证在岗（2024 年底）"), ("2—3 万", "高校年毕业生")]
    for i, (v, l) in enumerate(stats):
        x = 64 + i * 288
        els.append(R(x, 168, 272, 100, TINT, shape="roundRect"))
        els.append(T(x + 20, 182, 232, 40, v, 28, PRIMARY, True, "Helvetica Neue"))
        els.append(T(x + 20, 238, 232, 18, l, 10, MUTED))
    blocks = [
        ("数量缺口", "企业要能完成完整任务的人；应届生有知识点，缺完整任务经历。"),
        ("经验缺口", "28.2% 岗位要求 3—5 年经验；72.2% 企业把实战能力列为筛选重点。"),
        ("培养缺口", "792 所高校开专业；91.3% 有实训室，52.4% 有充足实训项目。"),
    ]
    for i, (title, detail) in enumerate(blocks):
        x = 64 + i * 384
        els.append(R(x, 292, 352, 200, TINT, shape="roundRect"))
        els.append(T(x + 24, 314, 304, 26, title, 16, INK, True))
        els.append(T(x + 24, 352, 304, 110, detail, 11, MUTED, False, line=145))
    els += BAND("企业要能完成「发现—定位—复盘」完整链路的人；会配置设备、会背协议，不等于能定位一次真实故障。", y=520)
    els += FOOT(2)
    return page(2, "三层缺口：200 万对 2—3 万，91.3% 对 52.4%", "data", "chart_with_insight", WHITE, els,
                "数量、经验、培养三层缺口与关键数字。", [])


def p03():
    els = HF("01 / 为什么现在", "四个执行缺口共同指向岗位标准未转化",
             "多数院校已有合作企业、实训室和协议；缺口在岗位标准有没有进入课堂。", title_size=28)
    rows = [
        ("专业与产业", "培养方案按年修订，SDN、云网、零信任按季变化；课程仍以协议原理和单一设备操作为主。", "学生学的不是企业用的", "岗位标准 → 能力点 → 培养方案"),
        ("课程与教材", "同一门课不同教师讲出不同深度；企业案例散落在个人硬盘，教材更新慢于故障场景变化。", "教师备课成本高，资源无法复用", "课程结构 + 场景任务 + 数字教材"),
        ("师资与场景", "双师比例 2020 年已达 53.9%/54%；当前缺的是实战经历与认定标准，35% 院校缺实战教师。", "实训指导能力不足", "教师工作坊 + 场景任务 + 企业案例"),
        ("评价与认证", "课程考试以选择题和简答题为主，证书与课程两张皮，评价结果不回流课程。", "学生分数高，但不敢放手做", "能力点 + 证据 + 认定规则"),
    ]
    els += TABLE(64, 170, [170, 390, 300, 292],
                 ["缺口", "具体表现", "后果", "对应机制"], rows,
                 row_h=80, font=9.5)
    els += BAND("四个缺口相互关联：专业定岗位，课程定任务，师资带任务，评价认结果。只补一个缺口，链条仍然断。", y=560)
    els += FOOT(3)
    return page(3, "四个执行缺口共同指向岗位标准未转化", "content", "three_column_cards", WHITE, els,
                "专业、课程、师资、评价四个执行缺口及对应机制。", [])


def p04():
    els = HF("01 / 为什么现在", "银行网点交易变慢：四层证据指向应用等待",
             "故障定位不是答对题，而是用采集、解析、诊断、复盘支持结论。", title_size=27)
    layers = [
        ("01", "采集与留存", "输入：物理链路/虚拟网络流量；输出：原始报文、会话记录。"),
        ("02", "解析与关联", "输入：报文、协议、交易指标；输出：统一时间线和会话视图。"),
        ("03", "诊断与验证", "输入：异常现象、告警；输出：缩小范围、用报文核实。"),
        ("04", "复盘与治理", "输入：业务影响、证据、结论；输出：复盘报告、改进建议。"),
    ]
    for i, (num, title, detail) in enumerate(layers):
        y = 180 + i * 100
        els.append(T(64, y, 34, 20, num, 11, PRIMARY, True, "Helvetica Neue"))
        els.append(T(104, y - 2, 460, 26, title, 15, INK, True))
        els.append(T(104, y + 26, 460, 44, detail, 10.5, MUTED, False, line=140))
        if i < 3:
            els.append(R(64, y + 80, 520, 1, LINE))
    els.append(R(620, 170, 596, 390, TINT, shape="roundRect"))
    els.append(T(644, 190, 548, 20, "示例：银行网点交易变慢", 11, PRIMARY, True))
    evidence = [
        ("10:12:04", "柜面到前置", "RTT 18ms，连接建立正常。"),
        ("10:13:04", "请求到达总行", "请求已到达总行接入区。"),
        ("10:14:04", "核心响应等待", "核心应用响应耗时 47 秒。"),
        ("10:15:04", "链路重传", "重传占比 1.2%，需结合基线判断。"),
    ]
    for i, (tm, title, detail) in enumerate(evidence):
        y = 228 + i * 62
        els.append(T(644, y, 180, 18, tm + " · " + title, 9.5, PRIMARY, True, "Helvetica Neue"))
        els.append(T(644, y + 20, 540, 20, detail, 10.5, MUTED))
    els.append(R(644, 480, 548, 60, PALE, shape="roundRect"))
    els.append(T(660, 492, 516, 38, "证据指向核心应用等待；数据库未采集，不能判断数据库故障。", 10.5, PRIMARY, True, line=140))
    els += BAND("没有采集到的地方，不能写进结论；结论必须逐条回指证据，并写明不可见边界。", y=594)
    els += FOOT(4)
    return page(4, "银行网点交易变慢：四层证据指向应用等待", "content", "left_text_right_image", WHITE, els,
                "银行案例的四层证据、结论与边界。", [])


def p05():
    els = HF("02 / 政策要求", "下一轮培养方案修订要做的三件事",
             "政策已经把「有没有合作」变成「有没有结果」；法律给依据，不给方法。", title_size=28)
    items = [
        ("01", "改培养方案", ["专业设置对接产业需求", "课程内容对接职业标准", "教学过程对接生产过程", "能力点、场景任务进方案"]),
        ("02", "补双师经历", ["排教师企业实践计划", "做双师认定与兼职教师", "共创企业案例与场景任务", "平台提供工作坊，不替代实践"]),
        ("03", "接评价与证书", ["课程目标与能力点对齐", "留存过程证据", "审核证书报名", "证书接行业/企业/评价机构"]),
    ]
    for i, (num, title, bullets) in enumerate(items):
        x = 64 + i * 384
        els.append(R(x, 180, 352, 330, TINT, shape="roundRect"))
        els.append(T(x + 24, 202, 304, 18, num, 10.5, PRIMARY, True, "Helvetica Neue"))
        els.append(T(x + 24, 230, 304, 28, title, 18, INK, True))
        for j, b in enumerate(bullets):
            els.append(T(x + 24, 280 + j * 34, 304, 22, "· " + b, 10.5, MUTED))
    els += BAND("政策解决「能不能做」，平台解决「怎么做、做到什么程度」；专业设置、学分认定、学历发放仍由学校负责。", y=550)
    els += FOOT(5)
    return page(5, "下一轮培养方案修订要做的三件事", "content", "two_column_comparison", WHITE, els,
                "培养方案、双师经历、评价证书三件政策要求与边界。", [])


def p06():
    els = HF("03 / 为什么是科来", "三项可教学资产：产品、场景、认证",
             "学校要改方案、补双师、接评价；科来的产品、场景和认证正好接在这三件事上。", title_size=28)
    assets = [
        ("01", "产品资产", ["RAS 采集回溯、UPM 业务性能、TSA 安全分析", "CMC 云网监控、混天绫智能运维、小科 AI", "430+ 知识产权，200Gbps，10,000+ 客户"], "可教学化：产品操作 → 岗位任务"),
        ("02", "场景资产", ["金融交易变慢、支付高峰、专线抖动", "能源专网告警、调度中断、采集缺失", "制造产线断连、采集质量、MES 断连"], "可教学化：故障案例 → 场景任务"),
        ("03", "认证资产", ["CSNA 自 2005 年运行，科来厂商认证", "现行 A/E/M 等级，另有 S/EW 方向", "发证主体是科来，不是行业机构或学校"], "可教学化：认证标准 → 课程与评价"),
    ]
    for i, (num, title, bullets, label) in enumerate(assets):
        x = 64 + i * 384
        els.append(R(x, 180, 352, 330, TINT, shape="roundRect"))
        els.append(T(x + 24, 202, 304, 18, num, 10.5, PRIMARY, True, "Helvetica Neue"))
        els.append(T(x + 24, 230, 304, 28, title, 18, INK, True))
        for j, b in enumerate(bullets):
            els.append(T(x + 24, 278 + j * 40, 304, 34, "· " + b, 10.5, MUTED))
        els.append(T(x + 24, 452, 304, 20, label, 9.5, PRIMARY, True))
    els += BAND("三项资产是原料，不是成品课程；还要经过编码、场景任务设计、评价设计和教师培训。", y=550)
    els += FOOT(6)
    return page(6, "三项可教学资产：产品、场景、认证", "content", "three_column_cards", WHITE, els,
                "科来的产品、场景、认证三项资产及教学化方向。", [])


def p07():
    els = HF("03 / 为什么是科来", "平台当前有两套能力语言：岗位六维与教学能力模型",
             "一套用于岗位、场景和课程，一套用于能力图谱与画像；两者正在建立映射，尚未统一。", title_size=26)
    els.append(R(64, 180, 552, 400, TINT, shape="roundRect"))
    els.append(T(88, 200, 504, 18, "岗位六维", 11, PRIMARY, True))
    els.append(T(88, 226, 504, 28, "service-ability-1..6", 17, INK, True, "Helvetica Neue"))
    dims = ["环境部署", "需求理解", "链路分析", "故障定位", "安全研判", "交付汇报"]
    for i, d in enumerate(dims):
        els.append(T(88, 278 + i * 40, 504, 22, "· " + d, 12, MUTED))
    els.append(T(88, 526, 504, 34, "用于岗位、场景任务和课程标注，也用于画像雷达。", 9.5, FAINT))
    els.append(R(664, 180, 552, 400, DEEP, shape="roundRect"))
    els.append(T(688, 200, 504, 18, "教学能力模型", 11, LIGHT, True))
    els.append(T(688, 226, 504, 28, "4 领域 / 8 单元 / 16 能力点", 17, WHITE, True))
    lines = [
        "领域：业务问题界定、链路与流量分析、故障定位判断、交付与复盘",
        "能力点：L2—L4、领域内权重 20—35、可观察的考核标准",
        "用途：能力图谱、学生画像和证据统计",
        "现状：两套模型目前只靠 sceneTaskId 弱关联",
    ]
    for i, line in enumerate(lines):
        els.append(T(688, 278 + i * 48, 504, 40, "· " + line, 10.5, PALE2, False, line=140))
    els.append(T(688, 500, 504, 34, "从岗位导入生成 6 领域/6 能力点，映射表是试点第一项交付物。", 9.5, LIGHT, True, line=140))
    els += BAND("能力语言不统一，课程、场景、测评就各说各话；统一映射比再建一套模型更急。", y=610)
    els += FOOT(7)
    return page(7, "平台当前有两套能力语言：岗位六维与教学能力模型", "content", "two_column_comparison", WHITE, els,
                "岗位六维与教学能力模型的并存、用途与映射现状。", [])


def p08():
    els = HF("04 / 能力模型", "工作轴：1 个工作项目、4 个工作任务、8 个流程、12 个技能点",
             "左轴回答「要会什么」，右轴回答「在哪件事上练」；技能点是两条轴的连接件。", title_size=25)
    steps = [("1", "工作项目", "银行网点跟岗记录（已脱敏）"), ("4", "工作任务", "对应 bank-task-1..4"),
             ("8", "工作流程", "每个任务 2 个流程"), ("12", "技能点", "带考核方式与课程章节"), ("16", "知识关联", "strong/medium/weak")]
    for i, (n, title, detail) in enumerate(steps):
        x = 64 + i * 224
        els.append(R(x, 168, 208, 110, TINT, shape="roundRect"))
        els.append(T(x + 18, 178, 60, 28, n, 22, PRIMARY, True, "Helvetica Neue"))
        els.append(TS(x + 18, 224, 172, 52, [(title, 12.5, INK, True, 2), (detail, 9.5, MUTED, False, 0)], line=135))
    rows = [
        ("确认报障与时间范围", "bank-task-1", "收集原话、对齐时间窗", "提取报障要素 / 圈定时间窗"),
        ("绘制网点到核心链路", "bank-task-2", "识别节点、关联业务会话", "绘制链路 / 关联五元组"),
        ("对比正常与异常会话", "bank-task-3", "选取基线、对比关键指标", "选择基线 / 解读传输指标"),
        ("提交定位与复盘报告", "bank-task-4", "组织证据链、形成建议", "组织证据 / 撰写报告"),
    ]
    els += TABLE(64, 312, [330, 190, 330, 302],
                 ["工作任务", "场景任务", "工作流程", "技能点"], rows,
                 row_h=62, font=9.5)
    els.append(T(64, 646, 1080, 20, "技能点带 abilityPointIds、courseChapterIndex、assessmentMethod；变更时先列影响对象，由责任人确认。", 10, MUTED))
    els += FOOT(8)
    return page(8, "工作轴：1 个工作项目、4 个工作任务、8 个流程、12 个技能点", "content", "timeline_horizontal", WHITE, els,
                "工作项目—任务—流程—技能点—知识关联的层级与银行示例。", [])


def p09():
    els = HF("04 / 能力模型", "五条链的交接物：缺一个，链条就断",
             "标准链、课程链、教学链、评价链、服务链各有输入输出；培养方案、教学计划、课表和证据把五条链接到一个学期。", title_size=26)
    chains = [
        ("标准链", "输入：岗位标准、行业标准", "输出：能力模型 cm-service-course-0 V1.0、编码表", "交接：版本"),
        ("课程链", "输入：能力模型、课程目标", "输出：course-0、教材版本、bank-task-1..4、量规", "交接：课程包"),
        ("教学链", "输入：培养方案、能力模型", "输出：RP-2026-001、TP-2026-001、4 条排课", "交接：学期"),
        ("评价链", "输入：场景任务、作品、答辩、考试", "输出：任务分、场景分、能力点达成、证书报名", "交接：证据"),
        ("服务链", "输入：画像、投递、企业反馈", "输出：就业材料、企业反馈", "交接：毕业季"),
    ]
    for i, (title, inp, out, handoff) in enumerate(chains):
        x = 64 + i * 224
        els.append(R(x, 180, 208, 340, TINT, shape="roundRect"))
        els.append(T(x + 18, 202, 172, 24, title, 16, INK, True))
        els.append(T(x + 18, 240, 172, 60, inp, 9.5, MUTED, False, line=140))
        els.append(T(x + 18, 310, 172, 80, out, 9.5, MUTED, False, line=140))
        els.append(T(x + 18, 410, 172, 34, handoff, 9.5, PRIMARY, True, line=140))
    els += BAND("卖模块只能解决「有没有」，交接物才决定「用不用得起来」；试点验收应看交接物，不看功能清单。", y=555)
    els += FOOT(9)
    return page(9, "五条链的交接物：缺一个，链条就断", "content", "three_column_cards", WHITE, els,
                "标准链、课程链、教学链、评价链、服务链的输入输出与交接物。", [])


if __name__ == "__main__":
    items = [p01(), p02(), p03(), p04(), p05(), p06(), p07(), p08(), p09()]
    for i, pg in enumerate(items, 1):
        meta = {"title": pg["title"], "type": pg["type"], "layout": pg["layout"],
                "brief": pg["_brief"], "image_queries": pg["_image_queries"]}
        save(i, pg, meta)

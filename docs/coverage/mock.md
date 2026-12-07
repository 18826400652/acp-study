# 模拟题库 v2 覆盖说明（150 道精编版）

更新日期：2026-12-07

本版本依据最新版《大模型ACP认证教程》（C1–C5）与《阿里云大模型ACP考试大纲-V4.pdf》，参考官网 `模拟题/20261028` 短小精悍、直切工程问题与原理辨析的风格，全量重建 150 道模拟题（100 单选 + 50 多选），精确匹配连续两场（每场 50 单选 + 25 多选）不重复配额。同步通过 `progress.js` 中的 `MOCK_BANK_VERSION = 2` 自动迁移清理旧版模拟题错题与草稿，保留全部练习题与卡片进度。

## 一、各考点题量与分布

| 考点 | 文件 | 单选 | 多选 | 合计 |
|---|---|---:|---:|---:|
| 大模型应用开发 | `data/mock/app-dev.json` | 18 | 8 | 26 |
| 大模型提示词工程 | `data/mock/prompt.json` | 14 | 8 | 22 |
| 大模型检索增强 | `data/mock/rag.json` | 20 | 10 | 30 |
| 大模型微调 | `data/mock/finetune.json` | 16 | 8 | 24 |
| 智能体应用开发 | `data/mock/agent-mm.json` | 16 | 8 | 24 |
| 生产环境应用实践 | `data/mock/production.json` | 16 | 8 | 24 |
| **合计** | — | **100** | **50** | **150** |

## 二、V4 大纲 34 项核心知识点覆盖映射

| 编号 | V4 核心知识点 | 对应模拟题号 |
|---|---|---|
| A1 | 大模型基本工作方式 | `app-dev-m003`、`app-dev-m004`、`app-dev-m005`、`app-dev-m006`、`app-dev-m007` |
| A2 | 核心参数与输出控制 | `app-dev-m001`、`app-dev-m008`、`app-dev-m009`、`app-dev-m010`、`app-dev-m011`、`app-dev-m012` |
| A3 | 多轮对话与流式输出 | `app-dev-m002`、`app-dev-m013`、`app-dev-m014`、`app-dev-m015`、`app-dev-m016` |
| A4 | 上下文窗口与幻觉应对 | `app-dev-m017`、`app-dev-m018`、`app-dev-m019`、`app-dev-m020`、`app-dev-m021` |
| A5 | API 安全管理与 Token 计费 | `app-dev-m022`、`app-dev-m023`、`app-dev-m024`、`app-dev-m025`、`app-dev-m026` |
| P1 | 系统提示词设计 | `prompt-m003`、`prompt-m004`、`prompt-m005`、`prompt-m006`、`prompt-m007` |
| P2 | 上下文工程 | `prompt-m008`、`prompt-m009`、`prompt-m010`、`prompt-m011` |
| P3 | 思维链、Meta Prompting、Few-shot | `prompt-m001`、`prompt-m002`、`prompt-m012`、`prompt-m013`、`prompt-m014`、`prompt-m015`、`prompt-m016` |
| P4 | 结构化输出与格式控制 | `prompt-m017`、`prompt-m018`、`prompt-m019` |
| P5 | 提示词的适用边界与局限 | `prompt-m020`、`prompt-m021`、`prompt-m022` |
| R1 | RAG 全链路：索引、检索、增强、生成 | `rag-m003`、`rag-m004`、`rag-m005`、`rag-m006`、`rag-m007`、`rag-m008` |
| R2 | 文本切分策略与检索质量 | `rag-m001`、`rag-m009`、`rag-m010`、`rag-m011`、`rag-m012`、`rag-m013` |
| R3 | 检索效果诊断与重排序 | `rag-m002`、`rag-m014`、`rag-m015`、`rag-m016`、`rag-m017`、`rag-m018`、`rag-m019`、`rag-m020`、`rag-m021` |
| R4 | 专家引导评测体系建设 | `rag-m022`、`rag-m023`、`rag-m024`、`rag-m025`、`rag-m026` |
| R5 | 多轮对话场景下的检索适配 | `rag-m027` |
| R6 | 知识库运维：更新、权限、版本管理 | `rag-m028`、`rag-m029`、`rag-m030` |
| F1 | 微调适用场景判断 | `finetune-m003`、`finetune-m004`、`finetune-m005`、`finetune-m006` |
| F2 | 训练基础：梯度下降、损失函数、过拟合与欠拟合 | `finetune-m007`、`finetune-m008`、`finetune-m009`、`finetune-m010`、`finetune-m011` |
| F3 | LoRA 微调与训练调参 | `finetune-m002`、`finetune-m012`、`finetune-m013`、`finetune-m014`、`finetune-m015`、`finetune-m016` |
| F4 | 蒸馏路径：数据合成、知识蒸馏、推理压缩 | `finetune-m001`、`finetune-m017`、`finetune-m018`、`finetune-m019`、`finetune-m020` |
| F5 | 训练数据合成与成本收益分析 | `finetune-m021`、`finetune-m022`、`finetune-m023`、`finetune-m024` |
| G1 | Function Calling 机制 | `agent-mm-m003`、`agent-mm-m004`、`agent-mm-m005` |
| G2 | ReAct 循环与 MCP 协议 | `agent-mm-m006`、`agent-mm-m007`、`agent-mm-m008` |
| G3 | 固定流程 vs 自主规划 | `agent-mm-m001`、`agent-mm-m009`、`agent-mm-m010`、`agent-mm-m011` |
| G4 | SubAgent 分层协作模式 | `agent-mm-m012`、`agent-mm-m013`、`agent-mm-m014` |
| G5 | 记忆体系与 Skill 应用 | `agent-mm-m002`、`agent-mm-m015`、`agent-mm-m016`、`agent-mm-m017`、`agent-mm-m018` |
| G6 | Harness Engineering 与闭环验证 | `agent-mm-m019`、`agent-mm-m020`、`agent-mm-m021`、`agent-mm-m022` |
| G7 | 多模态 API 调用与端到端应用架构 | `agent-mm-m023`、`agent-mm-m024` |
| D1 | 部署方案选型 | `production-m001`、`production-m003`、`production-m004`、`production-m005`、`production-m006` |
| D2 | 推理成本控制 | `production-m007`、`production-m008`、`production-m009`、`production-m010` |
| D3 | 生产稳定性保障 | `production-m011`、`production-m012`、`production-m013`、`production-m014` |
| D4 | 构建安全体系：内容安全、注入防护、纵深防御、合规备案 | `production-m002`、`production-m015`、`production-m016`、`production-m017`、`production-m018`、`production-m019` |
| D5 | 评测驱动开发 | `production-m020`、`production-m021` |
| D6 | AI 应用落地方法 | `production-m022`、`production-m023`、`production-m024` |

---
title: 线性代数 Linear Algebra
nickname: x1shang
date: 2026-10-27
tags: [math, linear-algebra, 课程214]
source: LinearAlgebra.md
ext: md
owner: true
---

**线性代数 Linear Algebra**

MATH214 · Fall 2026 · Yuan Lou

约定 $\mathbb F=\mathbb R$ 或 $\mathbb C$。线性相关、基和维数均相对于指定的数域。$\mathcal P_m(\mathbb F)$ 表示次数不超过 $m$ 的多项式空间，包含零多项式。

> **笔记说明**
>
> 按课堂首次讲授的主题编排，复习页和习题课按主题并入相应章节。手写稿第 3–27 页对应早期版前 25 页，第 28 页在早期版末页的基础上补入了行秩与列秩相等的另一种证明。课时只采用原稿明确注明的日期。
>
> 手写和讲义用 PDF 页序。Axler《Linear Algebra Done Right》第 4 版用书内印刷页码（含习题），本地教材 PDF 页序等于印刷页码加 $18$。
> 手写稿末尾的 RC 和矩阵、行列式复习页也按 PDF 页序在附录独立整理。

## 目录
**Contents**

- 课程框架
- 1. 向量空间与子空间
- 2. 张成、线性无关、基与维数
- 3. 线性映射、矩阵与秩
- 4. 行列式
- 5. 特征值与特征向量
- 6. 正交矩阵与二次型
- 7. 线性方程组
- 易错点
- 附录
  - A.1 RC1 抽象代数与子空间
  - A.2 RC2 张成、线性无关与基
  - A.3 行列式复习
  - A.4 矩阵运算、初等变换与求逆
  - A.5 正交性、谱定理与转置复习
- 参考资料

## 课程框架
**Course Overview**

线性关系由加法与数乘刻画。求解线性方程组时，可以在矩阵、向量和方程组之间切换。矩阵配合高斯消元，用来判断相容性并求解，也引出逆矩阵、秩与行列式。向量的线性组合引出张成、线性无关、基与维数。

![线性代数课程框架总览](assets/notes/linear-algebra/linear-algebra-overview.webp)

将解集看成空间后，可用子空间、核和像说明解的结构。进一步选择合适的基，矩阵运算可以化简，例如特征值分解、正交化和奇异值分解。手稿将正交投影与正定性列为这些工具的后续方向。

**手稿页末提醒：** 不要孤立地记忆定义。追问每个概念在①方程组与消元、②向量空间与线性映射中的意义与角色。

## 1. 向量空间与子空间
**Vector Spaces and Subspaces**

> **课时与教材**
>
> **课时：** `0918`、`0923`（RC1）。
> **教材：** Axler 4E 第 1 章，pp.1–26（§1A pp.2–11、§1B pp.12–17、§1C pp.18–26）。域的特征和四元数为习题课扩展。
> **页序对照：** 第 3–4 页见 1.1，第 5–6 页见 1.2–1.3，第 7–8 页见 1.4，第 9–10 页见 1.5，第 11–12 页为直和及第 1 章例题。

### 1.1 标量、向量与复数
**Scalars, Vectors and Complex Numbers**

**标量（scalar）**属于标量域 $\mathbb F$。向量则是所讨论向量空间的元素，可以是坐标列表、矩阵、多项式或函数，不限于平面上的箭头。

$$
\mathbb F^n=\{(x_1,\ldots,x_n):x_j\in\mathbb F\},
$$

$$
(x_1,\ldots,x_n)+(y_1,\ldots,y_n)
=(x_1+y_1,\ldots,x_n+y_n),
\qquad
\lambda(x_1,\ldots,x_n)=(\lambda x_1,\ldots,\lambda x_n).
$$

例如 $2(3,1)=(6,2)$，$(1,2)+(2,3)=(3,5)$。列表（list）保留次序，集合（set）不保留次序且不计重复。

![向量加法与数乘的几何意义](assets/notes/linear-algebra/linear-algebra-vector-operations.webp)

复数写为 $z=a+bi$，其中 $a,b\in\mathbb R$、$i^2=-1$：

$$
(a+bi)(c+di)=(ac-bd)+(ad+bc)i,
\qquad \overline z=a-bi.
$$

> **例题1：复数方程**
>
> 求 $z^2=i$。写 $z=a+bi$，比较实部、虚部：
>
> $$ a^2-b^2=0,\qquad2ab=1. $$
>
> 只能取 $a=b=\pm1/\sqrt2$，因此
>
> $$ z=\pm\frac{1+i}{\sqrt2}. $$
>
> 也可由 $i=e^{i\pi/2}$ 得到两个根 $\pm e^{i\pi/4}$。

> **例题2：复数除法**
>
> 计算 $\dfrac{2+3i}{3-4i}$，分子和分母同时乘以分母的共轭。
>
> $$ \frac{2+3i}{3-4i} =\frac{(2+3i)(3+4i)}{(3-4i)(3+4i)} =\frac{-6+17i}{25}. $$

**校正：**手写中的“$\mathbb C=\mathbb R^2$”应理解为通过 $a+bi\leftrightarrow(a,b)$ 识别，二者作为**实向量空间**同构。不能把它当作通常乘法下的域相等。$\dim_{\mathbb R}\mathbb C=2$，而 $\dim_{\mathbb C}\mathbb C=1$。

**域（field）**有加法、乘法，并满足交换律、结合律、分配律，存在加法单位元 $0$、乘法单位元 $1$，每个元素有加法逆元，每个非零元素有乘法逆元。$\mathbb R,\mathbb C$ 是域。一般矩阵乘法不交换，方阵全体也不是域。

**共轭与转置不同：**$\overline z$ 是复共轭；$A^{\mathsf T}$ 是矩阵转置。复矩阵还可有共轭转置 $\overline A^{\mathsf T}$，不能混写。

#### 域的特征与剩余类
**Characteristic and Residue Classes**

本小节允许 $\mathbb F$ 为任意域。域 $\mathbb F$ 的**特征（characteristic）**是使 $m\cdot1=0$ 的最小正整数 $m$，其中 $m\cdot1$ 表示把乘法单位元 $1$ 相加 $m$ 次。若没有这样的正整数，则特征为 $0$。域中非零元素的乘积不为零。因此正特征必为素数：若 $m=ab$ 且 $1<a,b<m$，则 $(a\cdot1)(b\cdot1)=0$ 与两因子均非零矛盾。

在 $\mathbb Z/n\mathbb Z$ 中，整数按模 $n$ 分为剩余类（residue classes），以 $[a]$ 表示 $a$ 所属的类。对 $n\ge2$，$\mathbb Z/n\mathbb Z$ 是域当且仅当 $n$ 是素数。若 $n=ab$ 且 $1<a,b<n$，则非零类 $[a][b]=[0]$。若 $n$ 为素数，每个 $[a]\ne[0]$ 都满足 $\gcd(a,n)=1$，由 $ua+vn=1$ 得 $[u][a]=[1]$。

> **例题3：比较模 $2$ 与模 $6$**
>
> $\mathbb Z/2\mathbb Z=\{[0],[1]\}$ 是特征为 $2$ 的域，元素个数记为 $|\mathbb F|=2$。$\mathbb Z/6\mathbb Z$ 中 $[2][3]=[0]$，而 $[2],[3]$ 均非零，所以它不是域。

**四元数（quaternions）。** $\mathbb H$ 中的元素可写为 $a+bi+cj+dk$，可作为以 $(1,i,j,k)$ 为基的实向量空间。四元数乘法中 $ij=k$、$ji=-k$，乘法不交换，因此 $\mathbb H$ 是除环。

### 1.2 向量空间公理及基本例子
**Vector Space Axioms and Examples**

向量空间 $V$ 必须先给定加法与数乘，且两种运算的结果仍在 $V$ 中，即封闭性（closure）。对所有 $u,v,w\in V$、$a,b\in\mathbb F$：

$$
\begin{aligned}
u+v&=v+u,&(u+v)+w&=u+(v+w),\\
v+0&=v,&v+(-v)&=0,\\
(ab)v&=a(bv),&1v&=v,\\
a(u+v)&=au+av,&(a+b)v&=av+bv.
\end{aligned}
$$

与讲义／教材定义 1.20 对齐。单位元公理先要求零向量存在，随后再证明其唯一性。

**典型空间：**$\mathbb F^n$、所有 $m\times n$ 矩阵、$\mathcal P(\mathbb F)$、函数空间 $\mathbb F^S$。函数空间使用逐点运算：

$$
(f+g)(x)=f(x)+g(x),\qquad(af)(x)=af(x).
$$

例如所有 $[0,1]\to\mathbb R$ 的实值函数构成实向量空间；零向量是恒为零的函数。

矩阵也可作为向量。例如实 $2\times2$ 矩阵中右下角固定为 $0$ 的全体，按逐项加法和数乘构成一个实向量空间。

> **例题4：多项式空间**
>
> 判断前两个多项式集合是否构成向量空间，并求包含所有二次多项式的最小向量空间。
>
> 1. 所有实系数多项式构成向量空间。
> 2. **次数恰为 $2$** 的多项式不构成向量空间：不包含零多项式，且乘以 $0$ 后不再有次数 $2$。相加也可能降次，例如
>    $$ (2x^2+x+2)+(-2x^2+x-2)=2x. $$
> 3. 包含所有二次多项式的最小向量空间是 $\mathcal P_2(\mathbb R)$，即次数不超过 $2$ 的多项式**连同零多项式**。
>
> **补充：**任意非零 $p\in\mathcal P_2$ 若不是二次，可写成 $(p+x^2)-x^2$，两项都是二次多项式；零多项式也由相同两项相减得到。故所有二次多项式确实张成 $\mathcal P_2$。

第一象限的向量集合以及非负坐标的向量集合都不构成实向量空间。向量运算图的右图显示，非零向量 $v$ 属于第一象限时，$-v$ 落在第三象限。

**页边词汇：** quadrant（象限）、octant（卦限）、axiom（公理）、polynomial（多项式）。$\exists$ 表示存在（for some），$\forall$ 表示任意（for all）。

### 1.3 零向量与逆元的唯一性
**Uniqueness of Zero and Additive Inverses**

**零向量唯一（1.26）：**若 $0,0'$ 都是加法单位元，则

$$
0'=0'+0=0+0'=0.
$$

**加法逆元唯一（1.27）：**若 $v+w=0$、$v+w'=0$，则

$$
w=w+0=w+(v+w')=(w+v)+w'=0+w'=w'.
$$

因此可无歧义地把逆元记为 $-v$。

**公理的推论（1.30–1.32）：**

$$
0v=0,\qquad a0=0,\qquad(-1)v=-v.
$$

第一式中左侧的 $0$ 是标量，右侧的 $0$ 是向量。证明 $0v=0$ 时，用

$$
0v=(0+0)v=0v+0v,
$$

再在等式两边加上 $0v$ 的加法逆元，消去一项。类似地，$a0=a(0+0)=a0+a0$；而

$$
v+(-1)v=(1-1)v=0v=0,
$$

由逆元唯一性得 $(-1)v=-v$。

**补充：**若 $av=0$ 且 $a\ne0$，乘以 $a^{-1}$ 可得 $v=0$。因此 $av=0$ 当且仅当 $a=0$ 或 $v=0$。

### 1.4 子空间
**Subspaces**

**子空间（subspace）：**$U\subseteq V$，并且在**与 $V$ 相同的加法和数乘**下构成向量空间（1.33）。

由讲义／教材 1.34，可只检查：

$$
0\in U,\qquad u,v\in U\Rightarrow u+v\in U,\qquad
a\in\mathbb F,u\in U\Rightarrow au\in U.
$$

手写使用的合并形式也正确：

$$
U\ne\emptyset,\qquad
\forall u,v\in U,\ \forall a\in\mathbb F,\quad au+v\in U.
$$

> **证明子空间判据**
>
> 若 $U$ 是子空间，则包含零向量，且 $au\in U$，再由加法封闭得 $au+v\in U$。
>
> 反过来，假设 $U\ne\varnothing$ 且 $au+v\in U$：
>
> 1. 任取 $w\in U$，令 $a=-1$、$u=v=w$，得到 $(-1)w+w=0\in U$。
> 2. 令 $a=1$，得到 $u+v\in U$。
> 3. 已知 $0\in U$，令 $v=0$，得到 $au\in U$。
>
> 因此零向量在 $U$ 内，两种运算均封闭，其余公理由环境空间继承。

**校正：**“非空”不能省略，否则空集也会真空地满足后面的全称条件。

> **例题5：带参数的子空间判别**
>
> 设 $b\in\mathbb F$，判断 $U_b$ 何时为子空间。
>
> $$ U_b=\{(x_1,x_2,x_3,x_4)\in\mathbb F^4:x_3=5x_4+b\}. $$
>
> $U_b$ 是子空间当且仅当 $b=0$：零向量属于它要求 $b=0$；反过来，$b=0$ 时条件是齐次线性关系，保持线性组合。
>
> **原稿的数乘检验。** 因为 $(0,0,b,0)\in U_b$，可以取 $x=(x_1,x_2,x_3,x_4)\in U_b$。若对数乘封闭，则对每个 $\phi\in\mathbb F$，$\phi x\in U_b$。一方面，$\phi x$ 满足定义式。另一方面，将 $x$ 的定义式乘以 $\phi$。两式对照：
>
> $$ \begin{aligned} \phi x_3&=5(\phi x_4)+b,\\ \phi x_3&=5(\phi x_4)+\phi b. \end{aligned} $$
>
> 因而 $b=\phi b$ 对所有 $\phi$ 成立。取 $\phi=0$ 得 $b=0$。反过来，$b=0$ 时，若 $u_3=5u_4$、$v_3=5v_4$，则 $(\phi u+v)_3=5(\phi u+v)_4$。再用 $0\in U_0$，得 $U_0$ 是子空间。

> **例题6：平面与子空间**
>
> $\mathbb R^2$ 是 $\mathbb R^3$ 的子空间吗？
>
> 按有序对和有序三元组的通常定义，不是，因为 $\mathbb R^2\not\subseteq\mathbb R^3$。但平面 $\{(x,y,0)\}$ 是 $\mathbb R^3$ 的子空间，并通过 $(x,y)\mapsto(x,y,0)$ 与 $\mathbb R^2$ 同构。

> **例题7：无常数项的多项式**
>
> 无常数项的多项式是否构成向量空间？
>
> 是。其形式为 $a_1x+\cdots+a_nx^n$，等价于满足 $p(0)=0$。零多项式满足条件，线性组合也保持零点条件。

#### 齐次方程组与几何图像
**Homogeneous Systems and Their Geometry**

线性方程组可写成

$$
\begin{cases}
a_{11}x_1+\cdots+a_{1n}x_n=b_1,\\
\vdots\\
a_{m1}x_1+\cdots+a_{mn}x_n=b_m,
\end{cases}
\qquad\Longleftrightarrow\qquad Ax=b.
$$

$A$ 是系数矩阵（coefficient matrix），$x$ 是未知量向量，$b$ 是右端向量（right-hand-side / RHS vector）。

**齐次系统 $Ax=0$ 的解集是子空间：**$A0=0$；若 $Au=Av=0$，则 $A(au+v)=aAu+Av=0$。非齐次系统 $Ax=b\ne0$ 的解集不包含零向量，因此不是子空间。

$\mathbb R^3$ 的子空间只有四种维数类型：$\{0\}$、过原点的直线、过原点的平面、$\mathbb R^3$。单个非零齐次线性方程描述平面；两个独立的齐次线性约束描述过原点的直线。

**校正：**手写顶部关于系数乘积非零的记号不能替代“约束独立”。一个平面方程只要求系数**不全为零**，不要求每个系数都非零。两个方程即使系数全非零，也可能互为倍数，仍只给出一个独立约束。

连续函数空间 $C([0,1],\mathbb R)$、在区间内可导的函数全体，以及 $\mathbb R$ 上的偶函数全体与奇函数全体，都是相应函数空间的子空间。函数上的齐次线性条件也能定义子空间，例如 $f(0)=0$。检查时沿用逐点加法和数乘，再看所给条件在取线性组合后是否仍成立。齐次线性方程组 $Ax=0$ 的解空间总含原点，也可能是整个环境空间，例如 $A=0$ 时。

### 1.5 子空间的和与交
**Sums and Intersections of Subspaces**

**和（sum，1.36–1.37）：**

$$
V_1+\cdots+V_m=\{v_1+\cdots+v_m:v_j\in V_j\}.
$$

例如 $x$ 轴与 $y$ 轴的**和**是整个坐标平面；它们的**并**只是两条轴，不能把并集误作和。

> **例题8：求两个子空间的和**
>
> 在 $\mathbb F^4$ 中设
>
> $$ U=\{(a,a,b,b):a,b\in\mathbb F\},\qquad W=\{(c,c,c,d):c,d\in\mathbb F\}. $$
>
> 求 $U+W$。结果为
>
> $$ U+W=\{(x,x,y,z):x,y,z\in\mathbb F\}. $$
>
> **两边包含法：**任何和的前两个坐标相等，得到“$\subseteq$”；反向用
>
> $$ (x,x,y,z)=(x,x,y,y)+(0,0,0,z-y), $$
>
> 右侧两项分别属于 $U,W$。
>
> 也可以先把 $U,W$ 都放进第一、二坐标相等的子空间，立即得到一个包含方向。
>
> **手写的生成向量法：**
>
> $$ \begin{aligned} U&=\operatorname{span}\{(1,1,0,0),(0,0,1,1)\},\\ W&=\operatorname{span}\{(1,1,1,0),(0,0,0,1)\}. \end{aligned} $$
>
> 注意 $(1,1,1,0)=(1,1,0,0)+(0,0,1,0)$，$(0,0,1,1)=(0,0,1,0)+(0,0,0,1)$。把 $U,W$ 中的生成式相加，再按这三个方向收集系数：
>
> $$ \begin{aligned} &x_1(1,1,0,0)+y_1(0,0,1,1) +x_2(1,1,1,0)+y_2(0,0,0,1)\\ &\quad=(x_1+x_2)(1,1,0,0) +(y_1+x_2)(0,0,1,0)+(y_1+y_2)(0,0,0,1). \end{aligned} $$
>
> 对任意目标系数 $x,y,z$，取 $x_2=0$、$x_1=x$、$y_1=y$、$y_2=z-y$ 即可。因此和空间由 $(1,1,0,0),(0,0,1,0),(0,0,0,1)$ 张成。

**页边词汇：** arbitrary（任意的）、ambiguous（有歧义的）、vigorous（有力的）、robust（稳健的）、rigorous（严谨的）。

**最小性（1.40）：**$V_1+\cdots+V_m$ 是包含每个 $V_j$ 的最小子空间。

> **证明和空间的最小性**
>
> 记 $S=V_1+\cdots+V_m$。
>
> 1. **含零。** 各 $V_j$ 的零向量相加得到 $0\in S$。
> 2. **数乘封闭。** 若 $u=\sum_j u_j\in S$、$u_j\in V_j$，则 $au=\sum_j au_j\in S$，因为每个 $au_j$ 仍属于 $V_j$。
> 3. **加法封闭。** 若 $u=\sum_j u_j$、$v=\sum_j v_j$，则 $u+v=\sum_j(u_j+v_j)\in S$，因为每个 $u_j+v_j\in V_j$。前三步说明 $S$ 是子空间。
> 4. **包含每个 $V_j$。** 对任意 $v\in V_j$，在其他位置填零就得到 $v\in S$。
> 5. **最小。** 若子空间 $W$ 包含所有 $V_j$，则它含有每个 $v_j$，也含有它们的和。因此 $S\subseteq W$。

**校正：**应写“包含**每一个** $V_j$ 的最小子空间”，不能简写成“$V$ 的最小子空间”。后者通常只是 $\{0\}$，含义不同。

**交也是子空间。** 任意一族子空间的交仍是子空间。

> **证明子空间的交**
>
> 以 $S=U\cap W$ 为例。由 $0\in U$ 且 $0\in W$，得 $0\in S$。若 $u,v\in S$，则 $u,v$ 同时属于 $U$ 和 $W$，故 $au+v$ 同时在二者中，即 $au+v\in S$。由子空间判据，$S$ 是子空间。对任意一族子空间，同样逐个检查即可。

> **例题9：子空间之和的消去律**
>
> $U_1+W=U_2+W$ 是否推出 $U_1=U_2$？
>
> 否。可取 $W=\operatorname{span}\{(1,0)\}$、$U_1=\operatorname{span}\{(0,1)\}$、$U_2=\operatorname{span}\{(1,1)\}$，则两个和都等于 $\mathbb R^2$，但 $U_1\ne U_2$。子空间相加没有一般的消去律。
>
> ![子空间之和消去律的反例（平面）](assets/notes/linear-algebra/linear-algebra-sum-cancellation.webp)
>
> 图中的 $W$、$U_1$、$U_2$ 是三条不同的过原点直线。
>
> **原稿的三维画法。** 在 $\mathbb R^3$ 的 $xy$ 平面画三条不同的过原点直线，比如 $W=\operatorname{span}\{(1,2,0)\}$、$U_1=\operatorname{span}\{(1,1,0)\}$、$U_2=\operatorname{span}\{(2,1,0)\}$。两次相加都张成 $\{(x,y,0):x,y\in\mathbb R\}$，但 $U_1\ne U_2$。
>
> ![子空间之和消去律的反例（三维）](assets/notes/linear-algebra/linear-algebra-sum-cancellation-3d.webp)

### 1.6 直和与唯一分解
**Direct Sums and Unique Decompositions**

若和空间中每个向量都能**唯一**写成 $v_1+\cdots+v_m$，其中 $v_j\in V_j$，则称直和（direct sum），记为 $V_1\oplus\cdots\oplus V_m$（1.41）。

**零分解判据（1.45）：**只要验证

$$
v_1+\cdots+v_m=0,\quad v_j\in V_j
\quad\Longrightarrow\quad v_1=\cdots=v_m=0.
$$

> **证明零分解判据**
>
> 若和是直和，则 $0=0+\cdots+0$ 已经是一种分解，按唯一性只能有这一种。
>
> 反过来，若 $\sum v_j=\sum w_j$，相减得到 $\sum(v_j-w_j)=0$，且每个 $v_j-w_j\in V_j$。零分解唯一便推出 $v_j-w_j=0$，从而任意向量的分解都唯一。

**两个子空间的特殊判据（1.46）：**

$$
U+W=U\oplus W\iff U\cap W=\{0\}.
$$

因为 $u+w=0$ 等价于 $u=-w\in U\cap W$。

> **例题10：两两交为零的三个子空间**
>
> 设有三个子空间。判断它们的和是否为直和。
>
> $$ V_1=\{(x,y,0)\},\quad V_2=\{(0,0,z)\},\quad V_3=\{(0,t,t)\}. $$
>
> 虽然两两交都是 $\{0\}$，却有
>
> $$ (0,1,0)+(0,0,1)+(0,-1,-1)=0, $$
>
> 这是非平凡零分解，因此和不直。对应讲义例 1.44。

> **例题11：平面中的直和**
>
> $U=\{(x,2x)\}$，$W=\{(-t,t)\}$。若 $(x,2x)=(-t,t)$，则 $x=-t$、$2x=t$，故 $x=t=0$。又对任意 $(a,b)$，
>
> $$ (a,b)=\left(\frac{a+b}{3},\frac{2(a+b)}3\right) +\left(-\frac{b-2a}{3},\frac{b-2a}{3}\right), $$
>
> 故 $\mathbb F^2=U\oplus W$。

> **例题12：构造补空间**
>
> 给 $U=\{(x,x,y,y)\}$ 找一个补空间，使 $\mathbb R^4=U\oplus W$。
>
> 手写尝试 $W_0=\{(a,b,b,a)\}$ 并标了叉；这个候选确实失败，因为
>
> $$ (1,1,1,1)\in U\cap W_0. $$
>
> 可选手写另记的
>
> $$ W_1=\{(a,0,b,0):a,b\in\mathbb R\}. $$
>
> 其交为零，且
>
> $$ (r,s,t,u)=(s,s,u,u)+(r-s,0,t-u,0). $$
>
> 另一正确选择是 $W_2=\{(a,-a,b,-b)\}$：
>
> $$ \begin{aligned} (r,s,t,u) &=\left(\frac{r+s}2,\frac{r+s}2,\frac{t+u}2,\frac{t+u}2\right)\\ &\quad+\left(\frac{r-s}2,-\frac{r-s}2,\frac{t-u}2,-\frac{t-u}2\right). \end{aligned} $$
>
> 这些分解都唯一，但**补空间本身不唯一**。

> **例题13：奇偶函数分解**
>
> 奇偶函数分解。
>
> 设 $V$ 为所有 $\mathbb R\to\mathbb R$ 的函数，$V_e,V_o$ 分别为偶函数、奇函数空间。若 $f=f_e+f_o$，由奇偶性有 $f(-x)=f_e(x)-f_o(x)$。两式相加解出偶函数项，相减解出奇函数项：
>
> $$ f_e(x)=\frac{f(x)+f(-x)}2,\qquad f_o(x)=\frac{f(x)-f(-x)}2. $$
>
> 换 $x$ 为 $-x$ 可直接验得 $f_e(-x)=f_e(x)$、$f_o(-x)=-f_o(x)$。将两项加回去得到 $f$，故 $V=V_e+V_o$。若 $g$ 同时为奇函数和偶函数，则 $g(x)=g(-x)=-g(x)$，在实数域中只有 $g=0$。因此 $V_e\cap V_o=\{0\}$，$V=V_e\oplus V_o$。对应第 1 章讲义最后的奇偶分解练习。

## 2. 张成、线性无关、基与维数
**Span, Linear Independence, Bases and Dimension**

> **课时与教材**
>
> **教材：** Axler 4E 第 2 章，pp.27–50（§2A pp.28–38、§2B pp.39–43、§2C pp.44–50）。
> **页序对照：** 第 13–14 页为张成、有限维与线性无关，第 15–16 页见 2.4–2.5，第 17–18 页见 2.6–2.8，第 19–20 页见 2.9–2.10。

### 2.1 线性组合与张成空间
**Linear Combinations and Span**

在坐标空间中，可用满足条件的元组集合、给定列表的张成空间，或一组基描述同一个子空间。比如用三维坐标表示向量时，基决定坐标的含义，常用的标准坐标轴互相正交。

![张成、线性无关、基与维数概念关系图](assets/notes/linear-algebra/linear-algebra-concept-map.webp)

向量 $v_1,\ldots,v_m$ 的线性组合（linear combination）是 $a_1v_1+\cdots+a_mv_m$，其中 $a_j\in\mathbb F$。所有这些组合构成张成空间（span）：

$$
\operatorname{span}(v_1,\ldots,v_m)
=\left\{\sum_{j=1}^m a_jv_j:a_j\in\mathbb F\right\}.
$$

空列表的张成空间约定为 $\{0\}$。张成空间是包含给定向量的最小子空间（2.6）：取系数全为零得到零向量；加法、数乘对应系数的相加和数乘；任何包含这些向量的子空间都包含它们的线性组合。

**校正：**“只要证明封闭”应放在已确认非空／包含零的前提下使用。另须区分“包含给定向量的最小子空间”和“环境空间的最小子空间”。

> **例题14：用坐标条件表示张成的平面**
>
> 求 $(1,0,1)$ 与 $(0,1,1)$ 的张成空间，并用方程描述。
>
> $$ \begin{aligned} \operatorname{span}\{(1,0,1),(0,1,1)\} &=\{(a,b,a+b):a,b\in\mathbb F\}\\ &=\{(x,y,z)\in\mathbb F^3:z=x+y\}. \end{aligned} $$
>
> **校正：**手写框内最后的 $\{(x,y,z)\}$ 省略了约束，容易被误认为整个 $\mathbb F^3$。这里始终只有两个自由参数，是一个平面；例如 $(0,0,1)$ 不在其中。与第 2 章讲义 PDF p.11 的两种描述一致。

**生成族（spanning family）与生成集（spanning set）：**带指标的族／列表可记录重复项；集合不计重复。重复向量不改变 span，但会影响列表是否线性无关。普通代数中的一次线性组合只允许**有限**个非零项；无限级数需要额外的收敛结构。

### 2.2 有限维与多项式空间
**Finite-Dimensional and Polynomial Spaces**

存在有限生成列表的向量空间称为有限维（finite-dimensional）；否则为无限维（infinite-dimensional）（2.9、2.13）。

$$
\mathcal P_m(\mathbb F)=\{p\in\mathcal P(\mathbb F):\deg p\le m\}
=\operatorname{span}(1,x,\ldots,x^m),\qquad m\ge0.
$$

零多项式的次数可约定为 $-\infty$，所以自动包含在 $\mathcal P_m$ 中。

**对照：**手写中次数界的符号较潦草，这里依讲义 2.10–2.12 和教材统一为 $\deg p\le m$。若用 $\deg p<m$，对应空间的维数会少一，不可混用。

$\mathbb F^n$、$\mathcal P_m(\mathbb F)$、$\{0\}$ 都有限维。$\mathcal P(\mathbb F)$ 无限维：任意有限个多项式的次数有一个上界 $m$，其线性组合次数也不超过 $m$，无法生成 $x^{m+1}$。

### 2.3 线性无关与高斯消元
**Linear Independence and Gaussian Elimination**

**线性无关（linearly independent, LI；2.15）：**

$$
a_1v_1+\cdots+a_mv_m=0\quad\Longrightarrow\quad a_1=\cdots=a_m=0.
$$

**线性相关（linearly dependent, LD；2.17）：**存在**不全为零**的系数使上述线性组合等于零。

**校正：**“不全为零”是 $(a_1,\ldots,a_m)\ne(0,\ldots,0)$，不是 $a_1+\cdots+a_m\ne0$。例如系数 $1,-1$ 的和为零，仍可给出非平凡线性关系。

**唯一表示的等价说法：**列表线性无关，当且仅当它的 span 中每个向量都有相对于这个列表的唯一系数表示。将两种表示相减，即可把问题化为零向量的表示。

> **例题15：用高斯消元判断线性无关**
>
> 判断下列三向量是否线性无关。
>
> $$ v_1=(1,1,2),\qquad v_2=(2,-1,5),\qquad v_3=(4,2,1). $$
>
> 把它们放为列，求解齐次系统：
>
> $$ \begin{pmatrix}1&2&4\\1&-1&2\\2&5&1\end{pmatrix} \begin{pmatrix}a\\b\\c\end{pmatrix}=0. $$
>
> 依次作 $R_2\leftarrow R_2-R_1$、$R_3\leftarrow R_3-2R_1$：
>
> $$ \begin{pmatrix}1&2&4\\0&-3&-2\\0&1&-7\end{pmatrix} \sim \begin{pmatrix}1&2&4\\0&1&2/3\\0&0&-23/3\end{pmatrix}. $$
>
> 从最后一行向上求得 $c=b=a=0$，所以三向量线性无关。

**补充：**允许的初等行变换是交换两行、某行乘以非零标量、给一行加上另一行的倍数。它们保持齐次方程组的解集，不是直接把矩阵“变成零”。

### 2.4 加入一个向量与删除冗余向量
**Adjoining a Vector and Removing Redundancy**

**加入判据：** 先假设 $v_1,\ldots,v_m$ 已经 LI，则

$$
v_1,\ldots,v_m,w\text{ LD}
\iff w\in\operatorname{span}(v_1,\ldots,v_m).
$$

> **证明加入向量的判据**
>
> 1. 若加入 $w$ 后线性相关，取一组非平凡关系 $\sum_{j=1}^m a_jv_j+bw=0$。若 $b=0$，由原列表 LI 得每个 $a_j=0$，矛盾。因此 $b\ne0$，移项并除以 $b$，得到 $w=-\sum_{j=1}^m(a_j/b)v_j$。
> 2. 若 $w\in\operatorname{span}(v_1,\ldots,v_m)$，则存在 $a_j$ 使 $w=\sum_{j=1}^m a_jv_j$。移项得到 $\sum_{j=1}^m a_jv_j-w=0$，其中 $w$ 的系数为 $-1$，故为非平凡关系。

**校正：** 不能无条件地说“第三个向量必须由前两个张成”。只有在前两个已知 LI 时，三向量相关才等价于第三个落在前两个的 span 中。相关性也不要求每个向量都由其他向量张成，只保证至少有一个冗余项。

**线性相关引理（2.19）：** 若 $v_1,\ldots,v_m$ LD，取一组非平凡关系，令 $k$ 为其中系数非零的最大下标，则

$$
v_k=-\sum_{j<k}\frac{a_j}{a_k}v_j
\in\operatorname{span}(v_1,\ldots,v_{k-1}).
$$

故删除 $v_k$ 后，span 不变。选“最大下标”的目的，是让 $k$ 后面的系数都为零；若只选任意非零系数，能解出该向量，但未必只用它前面的向量。

**推论：** 若 $v_k$ 属于删掉它以后那份列表的张成空间，则删去 $v_k$ 不改变张成空间。

> **证明删除冗余项**
>
> 删项后的列表是原列表的一部分，因此其张成空间包含于原张成空间。反过来，若 $v_k=\sum_{j\ne k}c_jv_j$，则
> $$ \sum_{j=1}^m a_jv_j =\sum_{j\ne k}a_jv_j+a_k\sum_{j\ne k}c_jv_j =\sum_{j\ne k}(a_j+a_kc_j)v_j. $$
> 故原张成空间也包含于删项后的张成空间。

**张成空间的和。** 一般

$$
\operatorname{span}\{a\}+\operatorname{span}\{b\}
=\operatorname{span}\{a,b\},
$$

而不等于 $\operatorname{span}\{a+b\}$。例如 $a=(1,0),b=(0,1)$ 时，左侧为 $\mathbb R^2$，后者只是一条直线。

### 2.5 长度定理与累加向量
**The Length Theorem and Partial Sums**

**长度定理（2.22）：** 同一有限维空间中，任意 LI 列表的长度不超过任意生成列表的长度。

$$
u_1,\ldots,u_r\text{ LI},\quad
\operatorname{span}(w_1,\ldots,w_s)=V
\quad\Longrightarrow\quad r\le s.
$$

> **证明长度定理**
>
> 将 $u_1$ 插到生成列表 $(w_1,\ldots,w_s)$ 的最前面。因为 $u_1$ 可由原列表张成，新列表相关。用相关引理，取一组非平凡关系中的最大非零下标，删掉该位置的向量，张成空间仍为 $V$。因 $u_1\ne0$，删掉的是一个 $w$。
>
> 假设已插入 $u_1,\ldots,u_{k-1}$。把 $u_k$ 放在它们之后、剩余 $w$ 之前。原列表张成 $V$，所以加入 $u_k$ 后仍产生非平凡关系。由于 $u_1,\ldots,u_k$ 线性无关，这组关系中一定有某个 $w$ 的系数非零。使用同一个引理，删去一个 $w$ 后仍张成 $V$。
>
> 每插入一个 $u_k$ 都会删去一个不同的 $w$。原列表只有 $s$ 个 $w$，故 $r\le s$。这对应讲义和教材的结果 2.22。

> **例题16：累加向量的张成空间**
>
> 令 $w_k=v_1+\cdots+v_k$，则
>
> $$ \operatorname{span}(v_1,\ldots,v_m)=\operatorname{span}(w_1,\ldots,w_m). $$
>
> **手写的系数法。** 展开右侧的一般线性组合：
>
> $$ \begin{aligned} \sum_{k=1}^m b_kw_k &=b_1v_1+b_2(v_1+v_2)+\cdots+b_m(v_1+\cdots+v_m)\\ &=(b_1+\cdots+b_m)v_1+(b_2+\cdots+b_m)v_2+\cdots+b_mv_m. \end{aligned} $$
>
> 给定 $b_1,\ldots,b_m$，上式给出一组 $v_k$ 的系数 $a_k$。反过来，给定任意一组 $a_k$，倒过来解得一组 $b_k$：
>
> $$ a_k=\sum_{j=k}^m b_j,\qquad b_k=a_k-a_{k+1}\ (k<m),\qquad b_m=a_m. $$
>
> 两个方向都能表示，因此两份列表张成同一个空间。也可直接用 $w_k=v_1+\cdots+v_k$、$v_1=w_1$ 与 $v_k=w_k-w_{k-1}$ 得到互相包含。

### 2.6 基及平移多项式基
**Bases and Shifted Polynomial Bases**

**基（basis；2.26）：** 既 LI 又张成整个空间的列表。单独满足其中一个条件不够。基通常不唯一，但有限维空间任意两个基的长度相等。

**等价判据（2.29）：**$v_1,\ldots,v_m$ 是 $V$ 的基，当且仅当每个 $v\in V$ 存在唯一表示

$$
v=a_1v_1+\cdots+a_mv_m.
$$

> **证明基与唯一表示的等价性**
>
> 若列表是基，由张成性可写出 $v=a_1v_1+\cdots+a_mv_m$。若又有 $v=b_1v_1+\cdots+b_mv_m$，相减得到 $\sum_{j=1}^m(a_j-b_j)v_j=0$。由 LI，$a_j-b_j=0$ 对每个 $j$ 成立。
>
> 反过来，所有向量都有表示，故该列表张成 $V$。零向量只有全零系数这一种表示，故该列表 LI。

**原稿旁注：基向量不要求互相垂直。** 图中的标准基 $(1,0),(0,1)$ 和旋转后的方向 $(1,1),(-1,1)$ 都是基。斜基 $(1,0),(1,1)$ 也是基，因为 $(x,y)=(x-y)(1,0)+y(1,1)$，系数唯一，但两向量的内积为 $1$。

![同一子空间的不同基示例](assets/notes/linear-algebra/linear-algebra-bases.webp)

> **例题17：平移多项式基**
>
> 证明 $1,x-2,(x-2)^2,(x-2)^3$ 是 $\mathcal P_3(\mathbb F)$ 的基。
>
> 写
>
> $$ p(x)=a_0+a_1x+a_2x^2+a_3x^3 =b_0+b_1(x-2)+b_2(x-2)^2+b_3(x-2)^3. $$
>
> 取 $x=2$ 并逐次求导得到
>
> $$ \begin{aligned} b_0&=p(2)=a_0+2a_1+4a_2+8a_3,\\ b_1&=p'(2)=a_1+4a_2+12a_3,\\ b_2&=\frac{p''(2)}{2!}=a_2+6a_3,\\ b_3&=\frac{p'''(2)}{3!}=a_3. \end{aligned} $$
>
> 把这些系数代回即可验证存在性。它们被 $p$ 唯一确定，说明表示唯一。
>
> **原稿的逐项验算。** 若 $b_0+b_1(x-2)+b_2(x-2)^2+b_3(x-2)^3=0$，比较 $x^3$ 项得 $b_3=0$。去掉这一项后，比较 $x^2$ 项得 $b_2=0$，再比较 $x$ 项得 $b_1=0$，最后由常数项得 $b_0=0$。故四个多项式线性无关。

### 2.7 相对坐标与基的次序
**Coordinates and Ordered Bases**

相对于有序基 $\mathcal B=(v_1,\ldots,v_m)$，若 $v=\sum a_jv_j$，则其坐标列表是 $(a_1,\ldots,a_m)$；用列向量表示时记为 $[v]_{\mathcal B}$。换基或改变基的次序，一般会改变坐标。

> **例题18：同一向量的相对坐标**
>
> $$ U=\{(x,y,x+2y):x,y\in\mathbb R\},\qquad \mathcal B=((1,0,1),(0,1,2)). $$
>
> $\mathcal B$ 张成 $U$，又由前两个坐标可直接看出 LI，所以是基。因为
>
> $$ (1,2,5)=1(1,0,1)+2(0,1,2), $$
>
> 其 $\mathcal B$ 坐标为 $(1,2)$。
>
> **对照：**讲义 PDF pp.53–54 对同一平面 $x+2y-z=0$ 使用另一组基 $\mathcal C=((-2,1,0),(1,0,1))$，得到 $(1,2,5)$ 的坐标为 $(2,5)$。两份答案都正确，差别来自所选基，不能据坐标不同判错。

### 2.8 缩减、扩充基与补空间
**Reducing and Extending Bases and Complements**

以下与讲义／教材同号结果对齐：

- **2.30：** 有限生成列表可以通过删除冗余项缩减为基。
- **2.31：** 每个有限维向量空间都有基。
- **2.32：** 有限维空间中的 LI 列表可以扩充为整个空间的基。
- **2.33：** 有限维空间的每个子空间都有补空间。

> **证明补空间的构造**
>
> 取 $U$ 的基 $u_1,\ldots,u_m$，扩充为 $V$ 的基
>
> $$ u_1,\ldots,u_m,w_1,\ldots,w_r. $$
>
> 令 $W=\operatorname{span}(w_1,\ldots,w_r)$。合起来张成 $V$，所以 $V=U+W$；若某向量同时属于 $U,W$，将两种表示相减得到这组基的线性关系，只能所有系数为零，因此 $U\cap W=\{0\}$，故 $V=U\oplus W$。

**校正：**此结论中的 $U$ 必须是**子空间**，不只是任意子集 $U\subseteq V$。原笔记的简写应补上这一假设。

从生成列表提取一组基时，可令 $B$ 初始为空，从左到右检查 $v_i$。若 $v_i\in\operatorname{span}B$ 则跳过，否则加入 $B$。原理是已有列表线性无关时，加入 $w$ 后仍线性无关当且仅当 $w$ 不在原列表的张成中。每一步保留之前向量的张成，最后得到原空间的一组基。

### 2.9 维数与基判别
**Dimension and Basis Tests**

**维数（dimension；2.35）：** 有限维空间任意一组基的长度，记为 $\dim V$。

> **证明任意两组基等长（2.34）**
>
> 设两组基的长度分别为 $m,n$。将第一组视为 LI 列表、第二组视为生成列表，长度定理给出 $m\le n$。交换两者的角色得到 $n\le m$，所以 $m=n$。

$$
\dim\mathbb F^n=n,\qquad
\dim\mathcal P_m(\mathbb F)=m+1,\qquad\dim\{0\}=0.
$$

若 $U\le V$ 且 $V$ 有限维，则 $\dim U\le\dim V$（2.37）；若再有两者维数相等，就有 $U=V$（2.39）。这里 $U\le V$ 表示 $U$ 是 $V$ 的子空间。

> **证明子空间的维数上界**
>
> 取 $U$ 的一组基，利用第 2.8 节的扩基定理，把它扩充成 $V$ 的一组基。扩充后的长度至少是原长度，故 $\dim U\le\dim V$。等号成立时，扩充没有添加向量，因此 $U$ 的基已张成 $V$，从而 $U=V$。

当 $\dim V=n$ 时：

$$
\begin{aligned}
\text{长度 }n\text{ 的 LI 列表}&\Longrightarrow\text{是基}\quad(2.38),\\
\text{长度 }n\text{ 的生成列表}&\Longrightarrow\text{是基}\quad(2.42).
\end{aligned}
$$

> **证明两条基判据**
>
> 第一条可用反证：若不张成，加入 span 外的一个向量仍 LI，得到长度 $n+1$ 的 LI 列表，与长度定理矛盾。第二条由“缩减为基”证明：已有 $n$ 项，不能再删，否则新基不足 $n$ 项。

**标量域不可省略：**$\mathbb C$ 在 $\mathbb C$ 上的基可取 $(1)$，在 $\mathbb R$ 上的基可取 $(1,i)$，故维数分别为 $1,2$。

#### 带多项式约束的基
**Bases for Constrained Polynomial Spaces**

> **例题19：求导数受限的多项式子空间的基**
>
> $U=\{p\in\mathcal P_3(\mathbb R):p'(5)=0\}$。
>
> 若 $p=a_0+a_1x+a_2x^2+a_3x^3$，则
>
> $$ a_1+10a_2+75a_3=0, $$
>
> 所以
>
> $$ p=a_0+a_2(x^2-10x)+a_3(x^3-75x). $$
>
> 因此 $1,x^2-10x,x^3-75x$ 是一组基：它们张成 $U$，比较 $x^3,x^2,1$ 的系数可证 LI。
>
> 手写提出的更方便的写法也正确：以 $x-5$ 展开，$p'(5)=0$ 恰好使一次项消失，得到另一组基
>
> $$ 1,(x-5)^2,(x-5)^3,\qquad\dim U=3. $$
>
> 对应讲义 PDF pp.82–83。

> **例题20：求过两个固定零点的多项式子空间的基**
>
> $U=\{p\in\mathcal P_3(\mathbb F):p(1)=p(2)=0\}$。
>
> 由两个不同的零点，
>
> $$ p(x)=(x-1)(x-2)(a+bx). $$
>
> 故一组基为 $(x-1)(x-2),\ x(x-1)(x-2)$，维数为 $2$。
>
> **补充：**两个多项式 LI，因为若 $(x-1)(x-2)(a+bx)\equiv0$，则必有 $a=b=0$。这是笔记中“is a …”未写完的结论。

### 2.10 子空间和的维数公式
**Dimension of a Sum of Subspaces**

对有限维子空间 $U,W$，

$$
\dim(U+W)=\dim U+\dim W-\dim(U\cap W)\qquad(2.43).
$$

特别地，若和为直和，则 $U\cap W=\{0\}$，所以

$$
\dim(U\oplus W)=\dim U+\dim W.
$$

> **证明子空间和的维数公式**
>
> 先取交空间的基 $c_1,\ldots,c_k$，分别扩充为 $U$ 的基 $(c_1,\ldots,c_k,u_1,\ldots,u_r)$ 和 $W$ 的基 $(c_1,\ldots,c_k,w_1,\ldots,w_s)$。拼成 $(c_1,\ldots,c_k,u_1,\ldots,u_r,w_1,\ldots,w_s)$ 后显然张成 $U+W$。若其某线性组合为零，则 $w$ 部分属于 $U\cap W$，可改用 $c$ 表示；再用 $W$ 的基的 LI 性得 $w$ 部分系数全为零，最后用 $U$ 的基得其余系数全为零。因此拼成的列表是基，长度为 $k+r+s=(k+r)+(k+s)-k$。

不能直接把集合的三项容斥公式套给三个子空间；若需要三个空间的维数，应逐次使用两空间公式。

## 3. 线性映射、矩阵与秩
**Linear Maps, Matrices and Rank**

> **课时与教材**
>
> **教材：** Axler 4E §3A–3D，pp.52–95。伴随见 §7A，pp.228–242。矩阵乘积的迹另见 §8D，pp.326–331，尤其是 p.326 的结果 8.49。
> **页序对照：** 第 21–22 页见 3.1–3.3，第 23–25 页为核、像、秩—零度及方程解集，第 26–28 页为矩阵表示、运算、行列秩与转置。第 29–39 页的可逆与换基部分见 3.11–3.12。

### 3.1 线性映射的定义与例子
**Linear Maps and Examples**

映射 $T:V\to W$ 线性（linear），意为对所有 $u,v\in V$、$a\in\mathbb F$：

$$
T(u+v)=Tu+Tv,\qquad T(av)=aTv.
$$

等价地，$T$ 保持所有有限线性组合：

$$
T\left(\sum_{j=1}^m a_jv_j\right)=\sum_{j=1}^m a_jTv_j.
$$

笔记中的图表达：先在输入端做线性组合再应用 $T$，与先分别应用 $T$ 再用同一组系数组合，得到相同结果。

![线性映射下的线性组合示意](assets/notes/linear-algebra/linear-algebra-linear-combination.webp)

**例子：**

- $T:\mathbb R\to\mathbb R,\ T(x)=x$ 线性；$T(x)=x+1$ 不线性。
- $T:\mathbb R^2\to\mathbb R,\ T(x_1,x_2)=ax_1+bx_2$ 线性，其中 $a,b$ 是固定常数。
- 零映射 $T(v)=0$ 线性。
- 求导映射 $D:\mathcal P_m(\mathbb F)\to\mathcal P_{m-1}(\mathbb F)$，$Dp=p'$，在 $m\ge1$ 时线性。
- 手写的二维变换
  $$
  T(x_1,x_2)=\left(\frac{x_1+x_2}{\sqrt2},\frac{-x_1+x_2}{\sqrt2}\right)
  $$
  是顺时针 $45^\circ$ 的旋转。

**校正：** 线性映射必有 $T0=0$，但不能反过来只检查这一条；例如 $x\mapsto x^2$ 也把零映为零。更不能理解成“只有零向量会映到零”：零映射把所有向量都映到零。

**LI 与映射前后的关系：** 若 $Tv_1,\ldots,Tv_m$ LI，则 $v_1,\ldots,v_m$ 一定 LI。因为对 $\sum a_jv_j=0$ 应用 $T$ 后，像的 LI 性迫使全部系数为零。反方向一般不成立；若 $T$ 另有单射性，则 LI 列表的像也 LI。

### 3.2 线性映射引理及映射空间
**The Linear Map Lemma and the Space of Linear Maps**

**线性映射引理（linear map lemma；3.4）：** 给定 $V$ 的基 $v_1,\ldots,v_n$，以及 $W$ 中任意指定的 $w_1,\ldots,w_n$，存在唯一线性映射 $T:V\to W$，使 $Tv_j=w_j$。

定义方式只能是

$$
T\left(\sum_{j=1}^n a_jv_j\right)=\sum_{j=1}^n a_jw_j.
$$

> **证明线性映射引理**
>
> 基给出唯一的输入坐标，所以该定义良好。若 $u=\sum a_jv_j$、$v=\sum b_jv_j$，则
>
> $$ T(u+v)=\sum(a_j+b_j)w_j=Tu+Tv, \qquad T(cu)=\sum ca_jw_j=cTu. $$
>
> 由此有线性性与存在性。任何满足指定基向量像的线性映射都必须服从上述公式，所以也有唯一性。注意目标中的 $w_j$ **不要求** LI，也不要求构成 $W$ 的基。

记线性映射空间为

$$
\mathcal L(V,W)=\{T:V\to W:T\text{ 线性}\}.
$$

定义逐点加法、数乘：

$$
(S+T)v=Sv+Tv,\qquad(aT)v=a(Tv).
$$

则 $\mathcal L(V,W)$ 自身是向量空间（3.5–3.6），其零向量是零映射。

### 3.3 复合的次序与交换条件
**Composition and Commutativity**

若 $T:U\to V$、$S:V\to W$，则

$$
ST=S\circ T:U\to W,\qquad (ST)u=S(Tu).
$$

先做右边的 $T$，再做左边的 $S$。只有空间匹配时复合才有定义。若要同时比较 $ST$ 和 $TS$，必须先检查二者各自的定义；同一空间上的算子 $S,T\in\mathcal L(V):=\mathcal L(V,V)$ 是典型场景。

复合满足结合律、分配律，通常不满足交换律。在兼容基下，若 $[T]=A$、$[S]=B$，则 $[ST]=BA$。

**手写命题的完整版本：** 设 $V$ 有限维、$T\in\mathcal L(V)$，若

$$
ST=TS\quad\text{对每个 }S\in\mathcal L(V)\text{ 都成立},
$$

则 $T=\lambda I$，其中 $\lambda\in\mathbb F$。反向也显然成立。

**校正：**“对每个 $S$”不能省略。只和某一个算子交换，不能推出 $T=\lambda I$：任意非标量矩阵都与单位矩阵交换。原手写还未说明为何可先写 $Te_j=\lambda_je_j$，这一步也需要证明。对应讲义 PDF pp.23–25。

> **证明与所有算子交换的判据**
>
> 固定基 $e_1,\ldots,e_n$，令 $P_j$ 只保留第 $j$ 个坐标，则
>
> $$ Te_j=TP_je_j=P_jTe_j\in\operatorname{span}(e_j). $$
>
> 因此可写 $Te_j=\lambda_je_j$。再令 $S_{ij}$ 把 $e_j$ 映为 $e_i$，把其余基向量映为零。交换关系给出
>
> $$ \lambda_i e_i=TS_{ij}e_j=S_{ij}Te_j=\lambda_j e_i, $$
>
> 所以所有 $\lambda_j$ 相同，$T=\lambda I$。零维空间中 $T=0$，结论同样成立。

### 3.4 核、像、单射与满射
**Null Spaces, Ranges, Injectivity and Surjectivity**

对 $T\in\mathcal L(V,W)$：

$$
\operatorname{null}T=\ker T=\{v\in V:Tv=0\},
\qquad
\operatorname{range}T=\{Tv:v\in V\}.
$$

核是定义域 $V$ 的子空间；像是陪域 $W$ 的子空间。核的封闭性由 $T(au+v)=aTu+Tv=0$ 得到；像的封闭性由 $aTu+Tv=T(au+v)$ 得到。两者都包含相应空间的零向量。

**单射（injective）：**$Tu=Tv\Rightarrow u=v$。

$$
T\text{ 单射}\iff\ker T=\{0\}\qquad(3.15).
$$

> **证明单射的核判据**
>
> 单射时，若 $v\in\ker T$，则 $Tv=0=T0$，故 $v=0$。
>
> 反过来，若 $\ker T=\{0\}$ 且 $Tu=Tv$，则 $T(u-v)=Tu-Tv=0$。所以 $u-v\in\ker T$，即 $u-v=0$，故 $u=v$。

**满射（surjective / onto）：**

$$
T\text{ 满射}\iff\operatorname{range}T=W.
$$

判断满射不能只看公式，还要看声明的陪域。例如求导 $D:\mathcal P_3\to\mathcal P_3$ 不满射，若改为 $D:\mathcal P_3\to\mathcal P_2$ 则满射。

> **例题21：计算核与像**
>
> 求下列映射的核与像。
>
> $$ T(x,y,z)=(x+y+z,\ 2x-y+z,\ 3x+2z),\qquad T:\mathbb R^3\to\mathbb R^3. $$
>
> 在标准基下，
>
> $$ A=\begin{pmatrix}1&1&1\\2&-1&1\\3&0&2\end{pmatrix}. $$
>
> **求核：**解 $A(x,y,z)^{\mathsf T}=0$。因为第三行等于前两行之和，
>
> $$ \left(\begin{array}{ccc|c}1&1&1&0\\2&-1&1&0\\3&0&2&0\end{array}\right) \;\sim\; \left(\begin{array}{ccc|c}1&1&1&0\\0&-3&-1&0\\0&0&0&0\end{array}\right) \;\sim\; \left(\begin{array}{ccc|c}1&0&2/3&0\\0&1&1/3&0\\0&0&0&0\end{array}\right). $$
>
> 先用原来的前两行之和消去第三行，再做 $R_2\leftarrow R_2-2R_1$。接着将第二行除以 $-3$，最后做 $R_1\leftarrow R_1-R_2$。
>
> 所以 $x=-2z/3$、$y=-z/3$，
>
> $$ \ker T=\operatorname{span}\{(-2/3,-1/3,1)\} =\operatorname{span}\{(-2,-1,3)\}. $$
>
> **求像：**由列规则，
>
> $$ \operatorname{range}T =\operatorname{span}\{(1,2,3),(1,-1,0),(1,1,2)\}. $$
>
> **原稿的第二次消元。** 将这三个像向量按行排列，也就是取 $A^{\mathsf T}$，直接化简其行空间：
>
> $$ \begin{pmatrix}1&2&3\\1&-1&0\\1&1&2\end{pmatrix} \;\sim\; \begin{pmatrix}1&2&3\\0&-3&-3\\0&-1&-1\end{pmatrix} \;\sim\; \begin{pmatrix}1&2&3\\0&-3&-3\\0&0&0\end{pmatrix}. $$
>
> 第一步从第二、三行各减第一行，第二步做 $R_3\leftarrow R_3-\tfrac13R_2$。有两行主元，故像空间维数是 $2$。原来的前两个像向量已经线性无关，因此它们组成一组基。
>
> 也可直接读出第三列与前两列的关系：
>
> $$ (1,1,2)=\frac23(1,2,3)+\frac13(1,-1,0). $$
>
> 前两列 LI，所以可取像空间的基为 $(1,2,3),(1,-1,0)$，秩为 $2$。也可写成
>
> $$ \operatorname{range}T=\{(a,b,c):c=a+b\}. $$
>
> 最后核对 $3=1+2$，符合秩—零度定理。

**补充：**行变换保持核，但一般不保持原矩阵的列空间。求像空间的基时，通常用消元确定主元列的位置，再返回**原矩阵**取相应的列；不能直接把化简后的列当作原像空间的基。

### 3.5 线性映射基本定理
**Rank–Nullity Theorem**

> **秩—零度定理（3.21）**
>
> 设 $V$ 有限维，$T\in\mathcal L(V,W)$。则
> $$ \dim V=\dim\ker T+\dim\operatorname{range}T. $$

$$
\operatorname{nullity}T=\dim\ker T,\qquad
\operatorname{rank}T=\dim\operatorname{range}T.
$$

**校正：**nullity 是**零度／核维数**，rank 才是**秩**。手写两者下方的中文标注容易混淆。直观上前者数“被消去的独立方向”，后者数“输出保留的独立方向”。定理要求定义域有限维，不必额外假设 $W$ 有限维。

> **证明秩—零度定理**
>
> 取 $\ker T$ 的基 $u_1,\ldots,u_m$，扩充成 $V$ 的基
>
> $$ u_1,\ldots,u_m,v_1,\ldots,v_r. $$
>
> 只需证 $Tv_1,\ldots,Tv_r$ 是像空间的基。
>
> 1. **张成：** 任意 $v=\sum a_ju_j+\sum b_kv_k$ 都满足 $Tv=\sum b_kTv_k$，因为 $Tu_j=0$。
> 2. **LI：** 若 $\sum c_kTv_k=0$，则 $\sum c_kv_k\in\ker T$，故可写成 $\sum d_ju_j$。移项得到上述扩充基的线性关系，因其 LI，全部 $c_k,d_j$ 为零。
>
> 因此 $\dim\operatorname{range}T=r$，而 $\dim V=m+r$、$\dim\ker T=m$，即得公式。

若 $\dim V>\dim W$，线性映射不能单射。例如投影 $\mathbb R^2\to\mathbb R,\ (x,y)\mapsto x$ 抹去一个方向。若 $\dim V<\dim W$，则不能满射。例如嵌入 $\mathbb R\to\mathbb R^2,\ x\mapsto(x,0)$ 的像只占一条直线。

![线性映射维数关系图](assets/notes/linear-algebra/linear-algebra-dimension-maps.webp)

原稿还用集合箭头图记这两个障碍。左图有不同输入落在同一个输出，右图有一个陪域中的点没有原像。

![单射与满射示意](assets/notes/linear-algebra/linear-algebra-injectivity-surjectivity.webp)

### 3.6 非齐次方程的解集
**Solutions of Inhomogeneous Equations**

若 $Tv=w$ 有一个特解 $v_0$，则所有解恰好组成

$$
v_0+\ker T=\{v_0+n:n\in\ker T\}.
$$

> **证明通解的结构**
>
> 若 $n\in\ker T$，则 $T(v_0+n)=Tv_0+Tn=w+0=w$，故 $v_0+n$ 是解。
>
> 若 $v$ 也是解，则 $T(v-v_0)=Tv-Tv_0=w-w=0$。所以 $n=v-v_0\in\ker T$，即 $v=v_0+n$。

**补充：** 这就是“非齐次通解 = 一个特解 + 齐次通解”。若 $w\notin\operatorname{range}T$，解集为空；若 $w\ne0$ 且有解，这个解集是平移后的子空间，即仿射空间，一般不是向量子空间。

### 3.7 线性映射的矩阵表示
**Matrix Representations of Linear Maps**

选定 $V$ 的有序基 $\mathcal B=(v_1,\ldots,v_n)$ 和 $W$ 的有序基 $\mathcal C=(w_1,\ldots,w_m)$，写

$$
Tv_j=\sum_{i=1}^m A_{ij}w_i.
$$

则 $T$ 的矩阵是 $A=\mathcal M(T;\mathcal B,\mathcal C)$。**第 $j$ 列是 $Tv_j$ 相对于目标基的坐标。**对任意 $v\in V$，

$$
[Tv]_{\mathcal C}=A[v]_{\mathcal B}.
$$

**校正：** 手写中的“$w=Av$”只有在把两端向量识别为相应坐标列时才可直接使用。抽象向量本身可能是函数或多项式，不能省略所选基与坐标的含义。

> **例题22：求导映射的矩阵**
>
> 求下列求导映射的矩阵。取 $D:\mathcal P_3(\mathbb R)\to\mathcal P_2(\mathbb R)$，两端标准基分别为 $(1,x,x^2,x^3)$ 与 $(1,x,x^2)$：
>
> $$ \mathcal M(D)=\begin{pmatrix} 0&1&0&0\\ 0&0&2&0\\ 0&0&0&3 \end{pmatrix}. $$
>
> 各列分别来自 $D1=0$、$Dx=1$、$Dx^2=2x$、$Dx^3=3x^2$。对应讲义 PDF p.63。

**矩阵空间的基：**$m\times n$ 矩阵可写成

$$
A=\sum_{i=1}^m\sum_{j=1}^n a_{ij}E_{ij},
$$

其中 $E_{ij}$ 只有第 $(i,j)$ 项为 $1$，其余为 $0$。这些矩阵构成标准基，所以矩阵空间维数为 $mn$；所有 $2\times3$ 矩阵的空间维数为 $6$。

> **例题23：由基向量的像写出矩阵**
>
> 在 $\mathbb R^2$ 的标准基下，若 $Te_1=(2,3)^{\mathsf T}$、$Te_2=(4,5)^{\mathsf T}$，则
> $$ [T]=\begin{pmatrix}2&4\\3&5\end{pmatrix},\qquad T(x,y)=(2x+4y,\,3x+5y). $$

### 3.8 矩阵加法、数乘与乘法
**Matrix Addition, Scalar Multiplication and Multiplication**

矩阵加法、数乘逐项定义。在**相同两端基**下，

$$
\mathcal M(S+T)=\mathcal M(S)+\mathcal M(T),\qquad
\mathcal M(aT)=a\mathcal M(T).
$$

![线性映射之和示意](assets/notes/linear-algebra/linear-algebra-map-sum.webp)

**校正：** 相同大小的数值矩阵可以相加，即使它们最初来自不同的抽象空间；但要把和解释为 $S+T$ 的矩阵，$S,T$ 须有相同定义域、陪域，并使用相同的基。不能由“矩阵大小相同”直接认为两个抽象映射可相加。

若 $A\in\mathbb F^{m\times n}$、$B\in\mathbb F^{n\times p}$，则

$$
(AB)_{ij}=\sum_{k=1}^n A_{ik}B_{kj},\qquad AB\in\mathbb F^{m\times p}.
$$

下面是原稿中二阶矩阵乘积的逐项写法。
$$
\begin{pmatrix}a&b\\c&d\end{pmatrix}
\begin{pmatrix}e&f\\g&h\end{pmatrix}
=\begin{pmatrix}ae+bg&af+bh\\ce+dg&cf+dh\end{pmatrix}.
$$

矩阵乘法来自线性映射复合：在兼容基下 $\mathcal M(ST)=\mathcal M(S)\mathcal M(T)$。通常 $AB\ne BA$，甚至它们大小可以不同。

设 $U\xrightarrow{T}V\xrightarrow{S}W$，三个空间分别取基 $\mathcal A,\mathcal B,\mathcal C$。对任意 $u\in U$，
$$
[STu]_{\mathcal C}
=\mathcal M(S;\mathcal B,\mathcal C)[Tu]_{\mathcal B}
=\mathcal M(S;\mathcal B,\mathcal C)\mathcal M(T;\mathcal A,\mathcal B)[u]_{\mathcal A}.
$$
由于 $[u]_{\mathcal A}$ 可以取 $\mathbb F^{\dim U}$ 中任意坐标列，比较两端对坐标列的作用得到
$$
\mathcal M(ST;\mathcal A,\mathcal C)
=\mathcal M(S;\mathcal B,\mathcal C)\mathcal M(T;\mathcal A,\mathcal B).
$$

在标准基下，先施加 $A$，再施加 $B$，复合对应的矩阵为 $BA$，因为 $B(Av)=(BA)v$。乘积的每列由左侧矩阵作用于右侧矩阵的对应列给出。

> **例题24：比较矩阵乘积 $AB$ 与 $BA$**
>
> 计算下列矩阵的两个乘积。
>
> $$ A=\begin{pmatrix}1&0&1\\0&1&1\end{pmatrix},\qquad B=\begin{pmatrix}2&1\\1&0\\1&2\end{pmatrix}. $$
>
> $$ AB=\begin{pmatrix}3&3\\2&2\end{pmatrix},\qquad BA=\begin{pmatrix}2&1&3\\1&0&1\\1&2&3\end{pmatrix}. $$
>
> **校正：**手写“diagonal is the same”不能理解为两个乘积的对角元逐项相同：此例一个是 $2\times2$，另一个是 $3\times3$。相同的是**对角元之和，即迹**：$\operatorname{tr}(AB)=3+2=5=2+0+3=\operatorname{tr}(BA)$。一般的矩形矩阵乘积也满足此关系；教材结果 8.49 给出证明。

矩阵加法遵循 $A+B=B+A$、$(A+B)+C=A+(B+C)$。矩阵数乘遵循 $(\lambda\mu)A=\lambda(\mu A)$、$(\lambda+\mu)A=\lambda A+\mu A$、$\lambda(A+B)=\lambda A+\lambda B$。在各式有定义时，矩阵乘法满足结合律与分配律：
$$
\begin{aligned}
(AB)C&=A(BC), & \lambda(AB)&=(\lambda A)B=A(\lambda B),\\
A(B+C)&=AB+AC, & (B+C)A&=BA+CA .
\end{aligned}
$$
零矩阵是加法单位元。$I_n$ 是 $n$ 阶单位矩阵，$\lambda I_n$ 是标量矩阵。

> **例题25：矩阵的加法与乘法**
>
> 矩阵加法逐项计算：
> $$ \begin{pmatrix}1&2\\3&6\end{pmatrix} +\begin{pmatrix}1&3\\2&4\end{pmatrix} =\begin{pmatrix}2&5\\5&10\end{pmatrix}. $$
> 矩阵乘法逐行配逐列：
> $$ \begin{pmatrix}1&2&3\\4&5&6\end{pmatrix} \begin{pmatrix}1&2&3&4\\2&3&4&5\\3&4&5&6\end{pmatrix} =\begin{pmatrix}14&20&26&32\\32&47&62&77\end{pmatrix}. $$

### 3.9 列秩、行秩与列—行分解
**Column Rank, Row Rank and Column–Row Factorization**

**列秩（column rank）：** 列空间的维数，即所有列向量中最多能选出的 LI 列的数目。**行秩（row rank）：** 行空间的维数。

**列—行分解（3.56）：** 设 $A\in\mathbb F^{m\times n}$ 的列秩为 $r>0$。选出 $r$ 个 LI 列作为列空间的基，排成矩阵 $C\in\mathbb F^{m\times r}$；把原矩阵每一列相对于这些基列的坐标排成 $R\in\mathbb F^{r\times n}$，便有

$$
A=CR.
$$

**校正：** 手写把 $C$ 写成“前 $r$ 列”，这需要额外说明：前 $r$ 列本来就构成列空间的基，或事先已对列重新排序。一般情形应选**主元列／任意一组基列**，不能直接取前 $r$ 列。

> **证明行秩等于列秩（列—行分解法）**
>
> 由 $A=CR$，$A$ 的每一行都是 $R$ 的行的线性组合，所以
>
> $$ \operatorname{rowrank}A\le r=\operatorname{colrank}A. $$
>
> 对 $A^{\mathsf T}$ 应用同一不等式，再利用转置交换行、列：
>
> $$ \operatorname{colrank}A =\operatorname{rowrank}A^{\mathsf T} \le\operatorname{colrank}A^{\mathsf T} =\operatorname{rowrank}A. $$
>
> 两边合起来得到相等，共同值记为 $\operatorname{rank}A$。若 $A=0$，行秩、列秩都为零，单独处理即可。

> **例题26：列—行分解与秩**
>
> 求下列矩阵的列—行分解，并读出秩。
>
> $$ A=\begin{pmatrix} 1&0&2&1\\ 2&1&4&3\\ 1&1&2&2 \end{pmatrix} =\underbrace{\begin{pmatrix}1&0\\2&1\\1&1\end{pmatrix}}_{C} \underbrace{\begin{pmatrix}1&0&2&1\\0&1&0&1\end{pmatrix}}_{R}. $$
>
> 第三列是第一列的 $2$ 倍，第四列是前两列之和；前两列 LI，所以秩为 $2$。也可看到第三行等于第二行减第一行。
>
> **对照：**讲义 PDF p.76 的数值矩阵与手写例题不同。这里保留手写的矩阵并重新计算，不直接套用讲义例题的 $C,R$。

#### 用主元列找列—行分解

设 $A\in\mathbb F^{m\times n}$ 的秩为 $r>0$。把 $A$ 化为简化行阶梯形 $\operatorname{rref}(A)$，从原矩阵中按顺序取主元所在的列，组成 $C$。取 $\operatorname{rref}(A)$ 的前 $r$ 行组成 $R$，则
$$
A=CR,\qquad C\in\mathbb F^{m\times r},\quad R\in\mathbb F^{r\times n}.
$$
若行化简由可逆矩阵 $E$ 左乘实现，则 $EA=\binom{R}{0}$，且 $EC=\binom{I_r}{0}$，故 $EA=ECR$。$R$ 的主元列是 $I_r$ 的列，其余各列给出原矩阵相应列在基列 $C$ 下的系数。当前 $r$ 列就是基列时，$R$ 才可直接写成 $(I_r\ \ K)$。由于 $C$ 单射、$R$ 满射，
$$
\ker A=\ker R,\qquad \operatorname{Col}(A)=\operatorname{Col}(C).
$$
因此 $R$ 保留了原矩阵各列之间的线性关系，$C$ 给出了像空间的一组基。

> **例题27：用主元列作列—行分解**
>
> 取主元所在的前两列作为 $C$。下面的分解表明第三列等于前两列之和，第四列等于第一列的 $2$ 倍加第二列的 $3$ 倍。
> $$ \begin{pmatrix} 1&0&1&2\\ 0&1&1&3\\ 1&1&2&5 \end{pmatrix} = \begin{pmatrix} 1&0\\ 0&1\\ 1&1 \end{pmatrix} \begin{pmatrix} 1&0&1&2\\ 0&1&1&3 \end{pmatrix}. $$
> 前两列线性无关，所以矩阵的秩是 $2$。

#### 行列秩相等的另一种证明

> **证明行秩等于列秩（正交补法）**
>
> 设 $A$ 为实 $m\times n$ 矩阵，$T(x)=Ax$。有 $\operatorname{range}T=\operatorname{Col}(A)$，因为 $Ax$ 正是按 $x$ 的分量对各列作线性组合。另一方面，$Ax=0$ 等价于 $x$ 与每一行正交，因此
> $$ \ker A=\operatorname{Row}(A)^\perp,\qquad \operatorname{Row}(A)=(\ker A)^\perp. $$
> 于是
> $$ \dim\ker T=n-\operatorname{rowrank}A,\qquad \dim\operatorname{range}T=\operatorname{colrank}A. $$
> 代入秩—零度定理即得 $\operatorname{rowrank}A=\operatorname{colrank}A$。这里的正交关系使用实内积。对复矩阵若采用标准 Hermitian 内积，应把普通行向量先逐项取共轭。

**求秩的几种做法。** 可以数消元后的主元，直接找出一组行空间或列空间的基，或用秩—零度定理从核维数求秩。还可找最大阶的非零子式：若存在 $k$ 阶非零子式，所选的 $k$ 列线性无关，故 $\operatorname{rank}A\ge k$。反过来，取 $r$ 个基列得到 $C$，再从 $C$ 中选 $r$ 个线性无关的行，便得到 $r$ 阶非零子式。

**用行列变换求秩。** 行、列初等变换分别对应左乘或右乘可逆矩阵，两种都不改变秩。可以选用行、列变换把矩阵化成左上角为 $I_r$、其余元素为零的分块矩阵，由此读出秩 $r$。

### 3.10 转置与运算性质
**Transposition and Its Properties**

对 $A\in\mathbb F^{m\times n}$，转置 $A^{\mathsf T}\in\mathbb F^{n\times m}$ 定义为

$$
(A^{\mathsf T})_{ij}=A_{ji}.
$$

$$
(A+B)^{\mathsf T}=A^{\mathsf T}+B^{\mathsf T},\qquad
(\lambda A)^{\mathsf T}=\lambda A^{\mathsf T},\qquad
(AB)^{\mathsf T}=B^{\mathsf T}A^{\mathsf T}.
$$

> **证明矩阵乘积的转置公式**
>
>
> $$ \bigl((AB)^{\mathsf T}\bigr)_{ij} =(AB)_{ji}=\sum_k A_{jk}B_{ki} =\sum_k(B^{\mathsf T})_{ik}(A^{\mathsf T})_{kj} =(B^{\mathsf T}A^{\mathsf T})_{ij}. $$
>
> 因此乘积转置时次序反转。这是普通转置，没有复共轭；即使在 $\mathbb C$ 上，$\lambda$ 也不变成 $\overline\lambda$。
>
> 另有 $(A^{\mathsf T})^{\mathsf T}=A$。

#### 实标准内积下的伴随

对实矩阵 $A\in\mathbb R^{m\times n}$、$x\in\mathbb R^n$ 和 $y\in\mathbb R^m$，有
$$
\langle Ax,y\rangle=\langle x,A^{\mathsf T}y\rangle.
$$
也就是 $(Ax)^{\mathsf T}y=x^{\mathsf T}(A^{\mathsf T}y)$。因此，在实标准内积下，$A^{\mathsf T}$ 表示由 $A$ 定义的线性映射的**伴随（adjoint）**。这里的伴随用内积定义。第 4.3 节的伴随矩阵 $\operatorname{adj}(A)$ 则由代数余子式构造。

> **证明内积恒等式与乘积转置**
>
> 写 $A=(a_{ij})$，按手稿提示逐项展开。
> $$ (Ax)^{\mathsf T}y =\sum_{i=1}^{m}\left(\sum_{j=1}^{n}a_{ij}x_j\right)y_i =\sum_{j=1}^{n}x_j\left(\sum_{i=1}^{m}a_{ij}y_i\right) =x^{\mathsf T}(A^{\mathsf T}y). $$
> 若 $B$ 的行数为 $n$，对两个因子依次应用这个等式，得到
> $$ \big\langle x,(AB)^{\mathsf T}y\big\rangle =\langle ABx,y\rangle =\langle Bx,A^{\mathsf T}y\rangle =\big\langle x,B^{\mathsf T}A^{\mathsf T}y\big\rangle. $$
> 这个等式对所有相应维数的 $x,y$ 都成立。取 $x$ 和 $y$ 分别为标准单位向量，比较各个矩阵条目，即得 $(AB)^{\mathsf T}=B^{\mathsf T}A^{\mathsf T}$。

> **例题28：矩阵的转置**
>
> 求下列矩阵的转置。
> $$ \begin{pmatrix}1&2&0\\3&-1&1\end{pmatrix}^{\mathsf T} =\begin{pmatrix}1&3\\2&-1\\0&1\end{pmatrix}. $$

### 3.11 可逆性与同构
**Invertibility and Isomorphisms**

对 $T\in\mathcal L(V,W)$，若存在 $S\in\mathcal L(W,V)$ 满足 $ST=I_V$ 且 $TS=I_W$，则 $T$ **可逆（invertible）**，$S$ 为其逆映射 $T^{-1}$。这里 $ST=I_V$ 称 $S$ 为 $T$ 的左逆，$TS=I_W$ 称 $S$ 为 $T$ 的右逆。若一个左逆 $L$ 和一个右逆 $R$ 同时存在，则 $L=L(TR)=(LT)R=R$，故逆映射唯一。

**逆矩阵的唯一性。** 若 $AB=BA=I$ 且 $AC=CA=I$，则 $B=BI=B(AC)=(BA)C=IC=C$。

> **可逆与双射**
>
> 线性映射 $T:V\to W$ 可逆当且仅当 $T$ 是双射。左逆的存在保证 $T$ 单射，右逆的存在保证 $T$ 满射。

> **证明可逆与双射等价**
>
> 若 $ST=I_V$，则 $Tu=Tv$ 蕴含 $u=STu=STv=v$。若 $TS=I_W$，则对每个 $w\in W$ 都有 $T(Sw)=w$。因此有双侧逆便是双射。
>
> 反过来，若 $T$ 是双射，对每个 $w\in W$，令 $Sw$ 为满足 $T(Sw)=w$ 的唯一向量。于是 $ST=I_V$、$TS=I_W$。要验证 $S$ 线性，注意
> $$ T\bigl(S(aw_1+bw_2)\bigr) =aw_1+bw_2 =T\bigl(aSw_1+bSw_2\bigr). $$
> 由 $T$ 的单射性即可得到 $S(aw_1+bw_2)=aSw_1+bSw_2$。

在有限维情形，单射也能构造左逆：先在 $\operatorname{range}T$ 上取逆，再令它在像空间的一个补空间上等于零。满射时给 $W$ 的每个基向量选一个原像，线性延拓便得到右逆。

> **例题29：有固定积分下限的求导逆映射**
>
> 令 $V=\{p\in\mathcal P(\mathbb R):p(0)=0\}$、$W=\mathcal P(\mathbb R)$，令 $Tp=p'$。若 $Tp=0$，则 $p$ 为常数，由 $p(0)=0$ 得 $p=0$。给定 $q(x)=\sum_{k=0}^m a_kx^k$，取
> $$ p(x)=\sum_{k=0}^m\frac{a_k}{k+1}x^{k+1}, $$
> 便有 $p\in V$ 且 $Tp=q$，故 $T$ 双射。逆映射为 $(T^{-1}q)(x)=\displaystyle\int_0^x q(s)\,ds$。

> **例题30：乘以 $x$ 的算子**
>
> 令 $M:\mathcal P(\mathbb R)\to\mathcal P(\mathbb R)$，$(Mp)(x)=xp(x)$。若 $Mp=0$，则比较系数可得 $p=0$，所以 $M$ 单射。每个像在 $0$ 处取值为零，常数多项式 $1$ 无原像，故 $M$ 不满射。

#### 同维有限维空间的可逆性判别

> **单射、满射与单侧逆**
>
> 若 $\dim V=\dim W<\infty$，则对 $T\in\mathcal L(V,W)$，
> $$ T\text{ 可逆}\iff T\text{ 单射}\iff T\text{ 满射}. $$
> 对 $S\in\mathcal L(W,V)$，有 $ST=I_V\iff TS=I_W$，任一式成立即有 $S=T^{-1}$。

> **证明同维有限维空间的可逆性判据**
>
> 单射给出 $\dim\ker T=0$，于是 $\dim\operatorname{range}T=\dim V=\dim W$，故满射。满射给出 $\dim\operatorname{range}T=\dim W=\dim V$，于是核维数为零。若 $ST=I_V$，由单射得到 $T^{-1}$，再在等式右侧复合 $T^{-1}$，可知 $S=T^{-1}$。若 $TS=I_W$，由满射同理得到 $S=T^{-1}$。有限维条件在这里不可省略，乘以 $x$ 的算子即为反例。

无限维空间上的求导 $D:\mathcal P(\mathbb R)\to\mathcal P(\mathbb R)$ 满射却不单射。

**增广矩阵求逆。** 方阵 $A$ 可逆时，初等行变换将 $(A\mid I)$ 化为 $(I\mid B)$，其中 $B=A^{-1}$。这是因为若总的行变换对应左乘 $P$，就有 $PA=I$，且同样的变换把右侧单位矩阵变为 $P$。若左块无法化成 $I$，则 $A$ 不可逆。

#### 同构与矩阵空间

若存在可逆线性映射 $V\to W$，则称 $V,W$ **同构（isomorphic）**，记作 $V\cong W$。恒等映射是一个同构。

> **有限维同构判据**
>
> 对同一标量域上的有限维向量空间，$V\cong W$ 当且仅当 $\dim V=\dim W$。

> **证明有限维同构判据**
>
> 若 $T:V\to W$ 是同构，秩—零度定理给出 $\dim V=0+\dim W$。反过来，若两端维数均为 $n$，取基 $(v_1,\ldots,v_n)$、$(w_1,\ldots,w_n)$，定义 $T(\sum_j a_jv_j)=\sum_j a_jw_j$。输入和输出都由相应基唯一表示，交换两组基便写出逆映射。

固定两端的基后，取矩阵表示本身也是线性同构
$$
\mathcal L(V,W)\cong\mathbb F^{m\times n},\qquad
\dim\mathcal L(V,W)=mn,
$$
其中 $n=\dim V$，$m=\dim W$。线性映射引理保证任一 $m\times n$ 矩阵恰好对应一个线性映射。

例如 $\mathcal L(\mathbb R^2,\mathbb R^2)$ 在选定基后对应所有实 $2\times2$ 矩阵，维数为 $4$。

### 3.12 坐标变换与矩阵换基
**Change of Coordinates and Basis**

向量空间本身没有预先选定的坐标。选定 $V,W$ 的有序基 $\mathcal B,\mathcal C$ 后，以 $\kappa_{\mathcal B}(v)=[v]_{\mathcal B}$、$\kappa_{\mathcal C}(w)=[w]_{\mathcal C}$ 记两端的坐标同构。$T$ 的矩阵 $A=\mathcal M(T;\mathcal B,\mathcal C)$ 在坐标空间之间作用。下图的两条路线等价。

**Space has no grid（原稿旁注，3Blue1Brown）。** 坐标用于表示向量，换一组基就可能换一组坐标。抽象向量也可以是函数或多项式，借助几何图像时要先说清图里的箭头或坐标代表什么。

![基变换与坐标表示示意](assets/notes/linear-algebra/linear-algebra-basis-coordinates.webp)

$$
[Tv]_{\mathcal C}=A[v]_{\mathcal B}.
$$
同一个向量在多组基下可以有不同坐标。若 $v_1,\ldots,v_n$ 是 $\mathcal B$ 的基向量，则 $\operatorname{range}T=\operatorname{span}(Tv_1,\ldots,Tv_n)$，且坐标同构把该像空间映到 $\operatorname{Col}(A)$。故 $\dim\operatorname{range}T=\operatorname{rank}A$，这个数与选基无关。

> **例题31：多项式求导在平移基下的矩阵**
>
> 令 $D:\mathcal P_2(\mathbb R)\to\mathcal P_1(\mathbb R)$。源基取 $\mathcal B=(1,1+x,(1+x)^2)$，目标基取 $\mathcal C=(1,1+x)$。因为三个源基向量的导数依次为 $0,1,2(1+x)$，
> $$ A=\begin{pmatrix}0&1&0\\0&0&2\end{pmatrix}. $$
> 若 $[p]_{\mathcal B}=(2,3,-1)^{\mathsf T}$，则 $[Dp]_{\mathcal C}=A[p]_{\mathcal B}=(3,-2)^{\mathsf T}$。直接求导也得 $Dp=3-2(1+x)$。

#### 恒等映射的矩阵与换基公式

若 $\mathcal B'=(v'_1,\ldots,v'_n)$ 是 $V$ 的另一组基，令 $P=\mathcal M(I_V;\mathcal B',\mathcal B)$。$P$ 的第 $j$ 列是 $[v'_j]_{\mathcal B}$，所以 $[v]_{\mathcal B}=P[v]_{\mathcal B'}$。在 $W$ 上同理取 $Q=\mathcal M(I_W;\mathcal C',\mathcal C)$，则 $[w]_{\mathcal C}=Q[w]_{\mathcal C'}$。写作基列表的乘法，就是 $\mathcal B'=\mathcal B P$、$\mathcal C'=\mathcal C Q$。

> **矩阵换基**
>
> 若 $A=\mathcal M(T;\mathcal B,\mathcal C)$、$A'=\mathcal M(T;\mathcal B',\mathcal C')$，则
> $$ A'=Q^{-1}AP. $$
> 即先转换为旧的源坐标，再作用 $A$，最后换回新的目标坐标。对同一空间上的算子，若两端同时作相同的基变换，则 $Q=P$，故 $A'=P^{-1}AP$。

> **证明矩阵换基公式**
>
> 对任意 $v\in V$，有 $[v]_{\mathcal B}=P[v]_{\mathcal B'}$、$[Tv]_{\mathcal C}=Q[Tv]_{\mathcal C'}$。两边分别代入 $[Tv]_{\mathcal C}=A[v]_{\mathcal B}$，得到
> $$ Q[Tv]_{\mathcal C'}=AP[v]_{\mathcal B'}, \qquad [Tv]_{\mathcal C'}=Q^{-1}AP[v]_{\mathcal B'}. $$
> 对所有输入坐标成立，因此新基下的矩阵是 $A'=Q^{-1}AP$。

> **例题32：判断换基矩阵的方向**
>
> 若
> $$ P=\begin{pmatrix}2&-1\\1&1\end{pmatrix} $$
> 的两列是新基在旧基下的坐标，那么 $P$ 把新坐标换成旧坐标。由于
> $$ P^{-1}=\frac13\begin{pmatrix}1&1\\-1&2\end{pmatrix}, $$
> 反方向要乘 $P^{-1}$。例如新基的第一个向量在新基下为 $(1,0)^{\mathsf T}$，转换到旧基下是 $(2,1)^{\mathsf T}$。

> **例题33：同一向量的两组坐标**
>
> 设 $\mathcal B=((1,0),(0,1))$，$\mathcal C=((1,0),(1,1))$。前一个标准基向量也是 $\mathcal C$ 的第一个向量，后一个标准基向量满足 $(0,1)=-(1,0)+(1,1)$，所以
> $$ \mathcal M(I;\mathcal B,\mathcal C)= \begin{pmatrix}1&-1\\0&1\end{pmatrix}. $$
> 因此 $[v]_{\mathcal B}=(a,b)^{\mathsf T}$ 对应 $[v]_{\mathcal C}=(a-b,b)^{\mathsf T}$。

用 $P_{\mathcal C\leftarrow\mathcal B}=\mathcal M(I;\mathcal B,\mathcal C)$ 表示从 $\mathcal B$ 坐标到 $\mathcal C$ 坐标的变换。其第 $j$ 列是 $[b_j]_{\mathcal C}$。反向变换与它复合为恒等，因此 $P_{\mathcal B\leftarrow\mathcal C}=P_{\mathcal C\leftarrow\mathcal B}^{-1}$。

> **例题34：二维换基与对角矩阵**
>
> 设 $\mathcal E$ 为标准基，$A_{\mathcal E}=\begin{pmatrix}2&1\\1&2\end{pmatrix}$，$\mathcal U=((1,1),(1,-1))$。计算 $A_{\mathcal U}$ 并检验换基方向。
> $$ P=P_{\mathcal E\leftarrow\mathcal U} =\begin{pmatrix}1&1\\1&-1\end{pmatrix},\qquad P^{-1}=\frac12\begin{pmatrix}1&1\\1&-1\end{pmatrix}. $$
> 例如 $\mathcal U$ 坐标 $(1,0)^{\mathsf T}$ 乘 $P$ 得标准坐标 $(1,1)^{\mathsf T}$。原矩阵分别将 $\mathcal U$ 的两个基向量放大为原来的 $3$ 倍和 $1$ 倍，故
> $$ A_{\mathcal U}=P^{-1}A_{\mathcal E}P=\begin{pmatrix}3&0\\0&1\end{pmatrix},\qquad PA_{\mathcal U}P^{-1}=\begin{pmatrix}2&1\\1&2\end{pmatrix}. $$

> **例题35：三维空间中的换基**
>
> 在标准基 $\mathcal E$ 下，
> $$ A_{\mathcal E}=\begin{pmatrix}2&0&1\\0&-1&0\\1&0&2\end{pmatrix}. $$
> 求 $\mathcal U=((1,1,0),(0,1,1),(1,0,1))$ 下的表示。两方向的换基矩阵为
> $$ P=\begin{pmatrix}1&0&1\\1&1&0\\0&1&1\end{pmatrix},\qquad P^{-1}=\frac12\begin{pmatrix}1&1&-1\\-1&1&1\\1&-1&1\end{pmatrix}. $$
> 于是
> $$ A_{\mathcal U}=P^{-1}A_{\mathcal E}P =\begin{pmatrix}0&-1&0\\-1&0&0\\2&2&3\end{pmatrix}. $$

> **例题36：区分标准坐标、相对坐标与映射**
>
> 令 $\mathcal B=((1,2,1),(2,1,1),(0,1,2))$，$\mathcal C=((1,1,0),(0,1,1),(1,1,1))$。依次写出三个 $\mathcal B$ 基向量的 $\mathcal C$ 坐标，得到
> $$ P_{\mathcal C\leftarrow\mathcal B} =\begin{pmatrix}1&0&-1\\1&-1&1\\0&2&1\end{pmatrix}. $$
> **原稿中打叉的一步。** 直接把标准坐标代进去会算出
> $$ \begin{pmatrix}1&0&-1\\1&-1&1\\0&2&1\end{pmatrix} \begin{pmatrix}1\\1\\0\end{pmatrix} =\begin{pmatrix}1\\0\\2\end{pmatrix}. $$
> 矩阵乘法本身成立，但算出的是以 $(1,1,0)^{\mathsf T}$ 为 $\mathcal B$ 坐标的向量，也就是 $b_1+b_2$ 的 $\mathcal C$ 坐标。
>
> 若 $v$ 的标准坐标是 $(1,1,0)^{\mathsf T}$，须先解 $v=\sum_j x_j b_j$，得到 $[v]_{\mathcal B}=(3,1,-2)^{\mathsf T}/5$，再乘上述矩阵，得 $[v]_{\mathcal C}=(1,0,0)^{\mathsf T}$。这也可由 $v=c_1$ 直接读出。
>
> $$ \begin{aligned} x_1+2x_2&=1,\\ 2x_1+x_2+x_3&=1,\\ x_1+x_2+2x_3&=0. \end{aligned} $$
>
> 由第一式得 $x_1=1-2x_2$，代入第二式得 $x_3=3x_2-1$。把两式代入第三式，得 $5x_2-1=0$，所以 $x_2=1/5$、$x_1=3/5$、$x_3=-2/5$。然后才乘换基矩阵：
>
> $$ P_{\mathcal C\leftarrow\mathcal B}\frac15 \begin{pmatrix}3\\1\\-2\end{pmatrix} =\frac15\begin{pmatrix}3+2\\3-1-2\\2-2\end{pmatrix} =\begin{pmatrix}1\\0\\0\end{pmatrix}. $$
>
> 另取线性映射 $T$ 满足 $T(c_j)=b_j$。那么 $\mathcal M(T;\mathcal C,\mathcal B)=I_3$，但 $T$ 在标准基下的矩阵为
> $$ \mathcal M(T;\mathcal E,\mathcal E) =P_{\mathcal E\leftarrow\mathcal B}I_3P_{\mathcal C\leftarrow\mathcal E}. $$
> 对同一个 $v=c_1$，这次输出是 $Tv=b_1=(1,2,1)^{\mathsf T}$。混用输入基和输出基时，需要同时追踪坐标转换与线性映射本身。原稿把这个过程写成三步：
>
> $$ \begin{pmatrix}1\\1\\0\end{pmatrix}_{\mathcal E} \xrightarrow{P_{\mathcal C\leftarrow\mathcal E}} \begin{pmatrix}1\\0\\0\end{pmatrix}_{\mathcal C} \xrightarrow{\mathcal M(T;\mathcal C,\mathcal B)} \begin{pmatrix}1\\0\\0\end{pmatrix}_{\mathcal B} \xrightarrow{P_{\mathcal E\leftarrow\mathcal B}} \begin{pmatrix}1\\2\\1\end{pmatrix}_{\mathcal E}. $$
>
> 若改定义 $S(b_j)=c_j$，则 $\mathcal M(S;\mathcal B,\mathcal C)=I_3$，输入方向恰好反过来。此时
> $$ [Sv]_{\mathcal E} =P_{\mathcal E\leftarrow\mathcal C}\frac15\begin{pmatrix}3\\1\\-2\end{pmatrix} =\frac15\begin{pmatrix}1\\2\\-1\end{pmatrix}. $$

## 4. 行列式
**Determinants**

> **课时与教材**
>
> **教材：** Axler 4E §9B 排列与交替性，pp.346–353，§9C 行列式，pp.354–369。

### 4.1 排列、逆序与行列式的定义
**Permutations, Inversions and the Determinant**

用 $S_n$ 表示 $\{1,\ldots,n\}$ 上所有排列的集合。若 $i<j$ 且 $\sigma(i)>\sigma(j)$，称 $(i,j)$ 是一个**逆序（inversion）**。记逆序数为 $\operatorname{inv}(\sigma)$，排列的符号为 $\operatorname{sgn}(\sigma)=(-1)^{\operatorname{inv}(\sigma)}$。例如排列 $(2,3,1)$ 中，$2$、$3$ 都在 $1$ 前面，逆序数为 $2$，符号为正。

> **行列式的排列公式**
>
> 对 $A=(a_{ij})\in\mathbb F^{n\times n}$，
> $$ \det A=\sum_{\sigma\in S_n}\operatorname{sgn}(\sigma) \prod_{i=1}^{n}a_{i,\sigma(i)}. $$
> 每项从每行取一个元素，且用到的列互不相同。各项的正负由所取列号的排列确定。

> **例题37：按排列计算三阶行列式**
>
> 计算 $A=\begin{pmatrix}1&2&3\\0&1&4\\5&6&0\end{pmatrix}$ 的行列式。
>
> | 列号排列 | 带符号乘积 |
> | --- | --- |
> | $(1,2,3)$ | $1\cdot1\cdot0=0$ |
> | $(2,3,1)$ | $2\cdot4\cdot5=40$ |
> | $(3,1,2)$ | $3\cdot0\cdot6=0$ |
> | $(3,2,1)$ | $-3\cdot1\cdot5=-15$ |
> | $(2,1,3)$ | $-2\cdot0\cdot0=0$ |
> | $(1,3,2)$ | $-1\cdot4\cdot6=-24$ |
>
> 因而 $\det A=40-15-24=1$。

### 4.2 萨吕斯法则与余子式展开
**Sarrus' Rule and Cofactor Expansion**

对 $3\times3$ 行列式，**萨吕斯法则（Sarrus' rule）** 把前两列抄到右边，以三条右下斜线的乘积和减去三条右上斜线的乘积和。
$$
\begin{aligned}
\det A={}&a_{11}a_{22}a_{33}+a_{12}a_{23}a_{31}+a_{13}a_{21}a_{32}\\
&-a_{13}a_{22}a_{31}-a_{11}a_{23}a_{32}-a_{12}a_{21}a_{33}.
\end{aligned}
$$

![三阶行列式萨吕斯法则示意](assets/notes/linear-algebra/linear-algebra-sarrus.webp)

把第 $i$ 行和第 $j$ 列删去，记所得子矩阵为 $A_{\widehat i,\widehat j}$。其行列式是**余子式（minor）**，代数余子式为 $C_{ij}=(-1)^{i+j}\det A_{\widehat i,\widehat j}$。沿第 $j$ 列展开时，
$$
\det A=\sum_{i=1}^n a_{ij}C_{ij}.
$$
沿任一行也可用对应的代数余子式展开。三阶时沿第三列的三项为 $a_{13}C_{13}+a_{23}C_{23}+a_{33}C_{33}$，符号依次为正、负、正。选零元素多的行或列可减少计算。

三阶代数余子式的符号从左上角的 $+$ 开始，沿行或列交替：
$$
\begin{pmatrix}
+ & - & +\\
- & + & -\\
+ & - & +
\end{pmatrix}.
$$

> **例题38：求指定位置的代数余子式**
>
> 设 $A=\begin{pmatrix}1&2&3\\4&5&6\\7&8&9\end{pmatrix}$。删去第 $2$ 行、第 $3$ 列，得
> $$ M_{23}=\begin{vmatrix}1&2\\7&8\end{vmatrix}=-6,\qquad C_{23}=(-1)^{2+3}M_{23}=6 . $$

### 4.3 行列式的性质与矩阵可逆性
**Determinants and Invertibility**

对同阶方阵，有 $\det I=1$、$\det(AB)=\det A\,\det B$、$\det A^{\mathsf T}=\det A$。行列式对每一列线性。交换两列变号，两列相同的行列式为零。若矩阵是上三角或下三角矩阵，行列式等于对角元的乘积。

> **例题39：行列式的行变换与三角化**
>
> 以 $A=\begin{pmatrix}1&3\\2&4\end{pmatrix}$ 为例。$\det A^{\mathsf T}=\det A=-2$，所以用行叙述的性质也适用于列。交换两行变号，把一行的公因子提出，及对一行的和作线性拆分，分别给出
> $$ \begin{vmatrix}1&3\\2&4\end{vmatrix} =-\begin{vmatrix}2&4\\1&3\end{vmatrix} =2\begin{vmatrix}1&3\\1&2\end{vmatrix} =\begin{vmatrix}1&3\\2&2\end{vmatrix} +\begin{vmatrix}1&3\\0&2\end{vmatrix}. $$
> 若两行成比例，行列式为零。因此给第一行加上第二行的一半，行列式保持不变：
> $$ \begin{vmatrix}2&5\\2&4\end{vmatrix} =\begin{vmatrix}1&3\\2&4\end{vmatrix} +\begin{vmatrix}1&2\\2&4\end{vmatrix} =-2 . $$
>
> 三角矩阵的行列式等于对角元乘积，可沿上三角矩阵的第一列或下三角矩阵的第一行展开并归纳。例如
> $$ \begin{vmatrix} 1&0&0&0\\2&3&0&0\\4&5&6&0\\7&8&9&10 \end{vmatrix}=1\cdot3\cdot6\cdot10=180. $$
> 若原矩阵不是三角矩阵，可以先用保持行列式的加行操作化简：
> $$ \begin{vmatrix}2&1&1\\4&3&3\\8&7&9\end{vmatrix} =\begin{vmatrix}2&1&1\\0&1&1\\0&3&5\end{vmatrix} =\begin{vmatrix}2&1&1\\0&1&1\\0&0&2\end{vmatrix}=4. $$

对 $n$ 阶矩阵，$\det(-A)=(-1)^n\det A$。若 $A$ 为实矩阵，则 $\operatorname{sgn}(\det(-A))=(-1)^n\operatorname{sgn}(\det A)$。

> **行列式与可逆性**
>
> 对 $n$ 阶方阵 $A$，
> $$ A\text{ 可逆}\iff \det A\ne0\iff\ker A=\{0\}. $$

> **证明行列式与可逆性的判别**
>
> **可逆推出行列式非零。** 取 $B=A^{-1}$。由 $AB=I$，
> $$ 1=\det I=\det(AB)=\det A\,\det B, $$
> 故 $\det A\ne0$。
>
> **行列式非零推出可逆。** 若列向量线性相关，可将其中一列写成其余列的线性组合。把该列按线性展开，每项都含两列相同，故 $\det A=0$。因此 $\det A\ne0$ 时，$n$ 列向量 $a_1,\ldots,a_n$ 线性无关，构成 $\mathbb F^n$ 的一组基。给定任意 $b\in\mathbb F^n$，存在唯一一组系数 $x_j$ 满足
> $$ b=x_1a_1+\cdots+x_na_n=Ax. $$
> 这说明 $x\mapsto Ax$ 是双射，故 $A$ 可逆。取 $b=0$ 也可直接看出，列线性无关等价于 $\ker A=\{0\}$。

#### 伴随矩阵与逆矩阵

令 $C=(C_{ij})$ 为 $A$ 的代数余子式矩阵。它的转置称为**伴随矩阵（adjugate）**，记为 $\operatorname{adj}(A)=C^{\mathsf T}$。

> **伴随矩阵恒等式与求逆**
>
> $$ A\operatorname{adj}(A)=\operatorname{adj}(A)A=\det(A)I_n. $$
> 方阵 $A$ 可逆当且仅当 $\det A\ne 0$，这时 $A^{-1}=\dfrac{\operatorname{adj}(A)}{\det A}$。

> **证明伴随矩阵恒等式与求逆公式**
>
> 对第一式按元素计算：
> $$ \bigl(A\operatorname{adj}(A)\bigr)_{ij} =\sum_{k=1}^n a_{ik}C_{jk}. $$
> $i=j$ 时，这是沿第 $i$ 行的行列式展开。$i\ne j$ 时，把 $A$ 的第 $j$ 行改为第 $i$ 行，记新矩阵为 $A'$。第 $j$ 行各项的代数余子式仍为 $C_{jk}$，所以这个和等于 $\det A'$。由于 $A'$ 有两行相同，它的行列式为零。另一侧恒等式可对 $A^{\mathsf T}$ 应用同一结论后转置得到。
>
> 在 $\det A\ne0$ 时，把伴随矩阵恒等式除以 $\det A$ 便得到逆矩阵。反过来，$\operatorname{adj}(A)$ 可看作由 $\det(A)$ 缩放后的逆矩阵。

## 5. 特征值与特征向量
**Eigenvalues and Eigenvectors**

> **课时与教材**
>
> **教材：** Axler 4E §5A–5B，pp.133–153，§5D，pp.163–174。行列式形式的特征多项式见 §9C p.363。

本章先用行列式求特征值，再选取特征向量作为基做对角化。对实对称矩阵，可选正交归一的特征向量，使换基矩阵成为正交矩阵。

![特征值与对角化路线图](assets/notes/linear-algebra/linear-algebra-eigenvalue-roadmap.webp)

### 5.1 特征值、特征向量与特征多项式
**Eigenvalues, Eigenvectors and the Characteristic Polynomial**

线性映射可能在某些方向上仅作标量伸缩。对方阵 $A$，若存在 $v\ne0$ 使 $Av=\lambda v$，则 $\lambda$ 是**特征值（eigenvalue）**，$v$ 是对应的**特征向量（eigenvector）**。在实数域中，$\lambda>0$ 时方向不变，$\lambda<0$ 时方向反转，$\lambda=0$ 时向量被映为零。其**特征空间（eigenspace）** 为 $E_\lambda=\ker(A-\lambda I)$，其中的非零向量都是 $\lambda$ 的特征向量。特征空间包含零向量。

> **特征方程**
>
> 对 $A\in\mathbb F^{n\times n}$，取首一的**特征多项式（characteristic polynomial）**
> $$ p_A(\lambda)=\det(\lambda I-A). $$
> $\lambda$ 是特征值，当且仅当 $(A-\lambda I)v=0$ 有非零解，亦即 $A-\lambda I$ 不可逆，等价于 $p_A(\lambda)=0$。求出根后，再对每个根求对应的核。$\det(A-\lambda I)=(-1)^np_A(\lambda)$，根相同。

> **例题40：从核读出特征空间**
>
> 设 $A=\begin{pmatrix}1&1\\2&2\end{pmatrix}$。$A(1,-1)^{\mathsf T}=0$，所以 $0$ 是特征值，且 $E_0=\operatorname{span}((1,-1))$。
> $$ p_A(\lambda)=(\lambda-1)(\lambda-2)-2=\lambda(\lambda-3). $$
> 另一特征值为 $3$，解 $(A-3I)v=0$ 得 $E_3=\operatorname{span}((1,2))$。

若特征多项式在所取数域中完全分解，把根按重数记为 $\lambda_1,\ldots,\lambda_n$。则
$$
p_A(\lambda)=\prod_{i=1}^{n}(\lambda-\lambda_i),\qquad
\sum_{i=1}^{n}\lambda_i=\operatorname{tr}A,\qquad
\prod_{i=1}^{n}\lambda_i=\det A .
$$
用行列式展开比较 $\lambda^{n-1}$ 项的系数 $-\sum_i a_{ii}$ 与 $-\sum_i\lambda_i$，再比较常数项 $(-1)^n\det A$ 与 $(-1)^n\prod_i\lambda_i$。对实矩阵也可在 $\mathbb C$ 中将全部根计入。

$A$ 与 $A^{\mathsf T}$ 的特征多项式相同，因此它们的特征值及代数重数相同。

> **证明转置保持特征多项式**
>
> 由于转置不改变行列式，
> $$ \det(\lambda I-A) =\det\big((\lambda I-A)^{\mathsf T}\big) =\det(\lambda I-A^{\mathsf T}). $$
> 两边在同一个 $\lambda$ 处取零值，所以 $\lambda$ 是 $A$ 的特征值，当且仅当它是 $A^{\mathsf T}$ 的特征值。

若 $Av=\lambda v$，逐次作用得 $A^kv=\lambda^kv$（$k$ 为非负整数），因此对任一多项式 $g$ 有 $g(A)v=g(\lambda)v$。

### 5.2 代数重数与几何重数
**Algebraic and Geometric Multiplicity**

| 名称 | 定义 | 求法 |
| --- | --- | --- |
| 代数重数 $m_a(\lambda)$ | $\lambda$ 作为特征多项式的根所出现的次数 | 分解 $p_A(t)$，读取因子 $t-\lambda$ 的指数 |
| 几何重数 $m_g(\lambda)$ | 对应特征空间 $E_\lambda$ 的维数 | $m_g(\lambda)=\dim\ker(A-\lambda I)=n-\operatorname{rank}(A-\lambda I)$ |

例如 $p_A(t)=(t-2)^3(t-5)$ 时，$m_a(2)=3$、$m_a(5)=1$。几何重数也就是同一特征值最多能找到的线性无关特征向量个数。

**性质**（下列求和均按所取数域中的互异特征值进行）

1. 对每个特征值 $\lambda$，$1\le m_g(\lambda)\le m_a(\lambda)$。
2. $A$ 可在 $\mathbb F$ 上对角化 $\iff\displaystyle\sum_\lambda m_g(\lambda)=n$。见第 5.3 节。
3. 若特征多项式在 $\mathbb F$ 上完全分解，则 $\displaystyle\sum_\lambda m_a(\lambda)=n$。

> **证明重数的界与总和**
>
> 特征值 $\lambda$ 至少有一个非零特征向量，所以 $s=\dim E_\lambda\ge1$。取 $E_\lambda$ 的一组基，再扩充为全空间的基。由于前 $s$ 个基向量都满足 $Av_i=\lambda v_i$，新基下的矩阵及其特征多项式为
> $$ \begin{pmatrix}\lambda I_s&B\\0&C\end{pmatrix}, \qquad p_A(t)=(t-\lambda)^s\det(tI-C). $$
> 所以根 $\lambda$ 的代数重数至少为 $s=m_g(\lambda)$。若 $p_A$ 完全分解，写成 $\prod_\lambda(t-\lambda)^{m_a(\lambda)}$，比较总次数便得 $\sum_\lambda m_a(\lambda)=n$。

> **例题41：重根只给出一条特征方向**
>
> 对
> $$ A=\begin{pmatrix}0&1&0\\0&0&1\\0&0&0\end{pmatrix}, $$
> $\lambda I-A$ 是上三角矩阵，故 $p_A(\lambda)=\lambda^3$。唯一特征值为 $0$，其代数重数为 $3$，但 $Ax=0$ 给出 $x_2=x_3=0$，几何重数为 $1$。

### 5.3 相似与对角化
**Similarity and Diagonalization**

若存在可逆矩阵 $P$ 使 $B=P^{-1}AP$，则称 $A$ 与 $B$ **相似（similar）**。这是同一线性变换在两组基下的矩阵表示。$P$ 把 $B$ 所用基下的坐标换成 $A$ 所用基下的坐标。关系可反向写为 $A=PBP^{-1}$。

> **相似矩阵的特征空间与不变量**
>
> 若 $B=P^{-1}AP$，则 $E_\lambda(B)=P^{-1}E_\lambda(A)$，其中 $E_\lambda(A)=\ker(A-\lambda I)$。因此 $P$ 将 $E_\lambda(B)$ 同构到 $E_\lambda(A)$。
>
> 相似矩阵的特征多项式、特征值、代数重数 $m_a$、几何重数 $m_g$、迹、行列式与秩均相同。

> **证明特征空间的对应关系及不变量**
>
> 对 $w\in\mathbb F^n$，利用 $P$ 可逆，有
> $$ \begin{aligned} Bw=\lambda w &\iff P^{-1}APw=\lambda w \\ &\iff A(Pw)=\lambda(Pw) \\ &\iff Pw\in E_\lambda(A) \\ &\iff w\in P^{-1}E_\lambda(A). \end{aligned} $$
> 由此得到特征空间的对应关系。$P$ 在两个特征空间之间给出可逆线性映射，所以它们维数相同，即几何重数相同。
>
> 由 $\lambda I=P^{-1}(\lambda I)P$，
> $$ \begin{aligned} \det(\lambda I-B) &=\det\big(P^{-1}(\lambda I-A)P\big)\\ &=\det(P^{-1})\det(\lambda I-A)\det(P)\\ &=\det(\lambda I-A). \end{aligned} $$
> 最后一步用 $\det(P^{-1})\det(P)=1$。比较特征多项式的根及其重数、$\lambda^{n-1}$ 项系数和常数项，依次得到特征值与代数重数、迹和行列式均相同。左右乘可逆矩阵保持秩，故 $\operatorname{rank}B=\operatorname{rank}A$。

**反例。** $I_2$ 与 $J=\begin{pmatrix}1&1\\0&1\end{pmatrix}$ 的特征多项式都是 $(t-1)^2$，但 $E_1(I_2)=\mathbb F^2$，$E_1(J)=\operatorname{span}(e_1)$。几何重数不同，所以两矩阵不相似。

**补充。** 即使上述不变量全部相同，也可能不相似。令 $N_k$ 为 $k$ 阶矩阵，其中 $(N_k)_{i,i+1}=1$（$1\le i<k$），其余元素为 $0$。比较 $C=I_4+\operatorname{diag}(N_3,N_1)$ 与 $D=I_4+\operatorname{diag}(N_2,N_2)$。两者的特征多项式都是 $(t-1)^4$，特征值 $1$ 的几何重数均为 $2$，且都可逆，所以上述不变量全部相同。但 $(C-I_4)^2\ne0$ 而 $(D-I_4)^2=0$。若 $C,D$ 相似，这两个平方矩阵也应相似，故 $C,D$ 不相似。

> **例题42：交换乘积的特征值与相似性**
>
> 设 $A,B$ 为同阶方阵。若 $ABv=\lambda v$、$v\ne0$ 且 $\lambda\ne0$，则 $Bv\ne0$，否则 $ABv=0$ 与 $\lambda v\ne0$ 矛盾。又
> $$ BA(Bv)=B(ABv)=\lambda(Bv), $$
> 所以 $\lambda$ 也是 $BA$ 的特征值。交换 $A,B$ 可得反向结论。对 $\lambda=0$，由 $\det(AB)=\det A\det B=\det(BA)$，两个乘积同时可逆或同时不可逆，所以也同时有或没有特征值 $0$。若 $A$ 还可逆，则 $A^{-1}(AB)A=BA$，两矩阵相似。

> **不同特征值的特征空间之和是直和**
>
> 设 $\lambda_1,\ldots,\lambda_m$ 是 $A$ 在 $\mathbb F$ 中两两不同的特征值。
>
> 1. 从每个 $E_{\lambda_j}$ 中各取一个非零向量 $v_j$，则 $v_1,\ldots,v_m$ 线性无关。
> 2. $E_{\lambda_1}+\cdots+E_{\lambda_m}=E_{\lambda_1}\oplus\cdots\oplus E_{\lambda_m}$。
> 3. 合并各特征空间的基，得到这个直和的一组基，维数满足下式。
>
> $$ \dim(E_{\lambda_1}\oplus\cdots\oplus E_{\lambda_m}) =\sum_{j=1}^m\dim E_{\lambda_j}. $$

> **证明线性无关、直和与维数相加**
>
> 当 $m=1$ 时结论直接成立。以下设 $m\ge2$。对任意 $v\in E_{\lambda_j}$，由 $Av=\lambda_j v$ 得
> $$ (A-\lambda_i I)v=(\lambda_j-\lambda_i)v. $$
> 当 $j=i$ 时，这个因子把 $v$ 映成零。设 $w_1+\cdots+w_m=0$，其中 $w_j\in E_{\lambda_j}$。对等式两边依次左乘 $A-\lambda_2 I,\ldots,A-\lambda_m I$。第 $j$ 项（$j\ge2$）被因子 $A-\lambda_j I$ 消去，只留下
> $$ \left(\prod_{j=2}^m(\lambda_1-\lambda_j)\right)w_1=0. $$
> 特征值互异，所以乘积非零，故 $w_1=0$。若从线性组合 $\sum_j c_jv_j=0$ 出发，取 $w_j=c_jv_j$，这一步给出 $c_1(\lambda_1-\lambda_2)\cdots(\lambda_1-\lambda_m)v_1=0$。因 $v_1\ne0$，故 $c_1=0$。
>
> 要单独留下第 $i$ 项，就用 $\prod_{j\ne i}(A-\lambda_j I)$ 左乘原等式，同理得到 $w_i=0$。因此从各特征空间取出的非零向量线性无关，各特征空间之和也是直和。
>
> 合并各空间的基后，所得向量组张成这个直和。检查线性无关时，先按特征空间归组。由直和性质，每个空间中的线性组合分别为零，再由各自基的线性无关性得到所有系数为零。合并基的长度就是各空间的维数之和。

> **对角化判别**
>
> 对 $A\in\mathbb F^{n\times n}$，以下条件等价。
>
> 1. $A$ 可在 $\mathbb F$ 上对角化。
> 2. 各特征空间张成 $\mathbb F^n$。等价地，有一组由特征向量构成的基，或 $\displaystyle\sum_\lambda\dim E_\lambda=n$，其中只对不同的特征值求和。
> 3. $p_A(t)$ 在 $\mathbb F$ 上分裂为一次因子的乘积，且每个特征值的几何重数等于代数重数。

> **证明对角化判别**
>
> **①与②等价。** 若 $P^{-1}AP=\Lambda$，则 $AP=P\Lambda$，所以 $P$ 的列恰好是一组特征向量基。给定一组特征向量基并将其按列排成 $P$，便反过来得到这个对角化。由直和，合并各特征空间的基能张成全空间，当且仅当长度等于 $n$。
>
> **②与③等价。** 由 $m_g(\lambda)\le m_a(\lambda)$，
> $$ \sum_\lambda m_g(\lambda)\le\sum_\lambda m_a(\lambda)\le n. $$
> 若左端等于 $n$，两处都是等号。右端等号说明数域内已有所有根，左端等号说明每个几何重数都达到代数重数。反过来，若特征多项式完全分解且各重数相等，两边求和便得到 $\sum_\lambda m_g(\lambda)=n$。

**对角化步骤**

1. 解 $p_A(\lambda)=\det(\lambda I-A)=0$，找出所取数域中的特征值。
2. 对每个 $\lambda$，解 $(A-\lambda I)v=0$，取一组解空间的基。
3. 若能取满 $n$ 个线性无关的特征向量，将它们依次排成 $P=(v_1\ \cdots\ v_n)$。不足 $n$ 个则无法在该数域上对角化。
4. 在 $\Lambda=\operatorname{diag}(\lambda_1,\ldots,\lambda_n)$ 中按 $P$ 的列顺序填入对应的特征值。先按列核对 $AP=P\Lambda$，再左乘 $P^{-1}$：

$$
AP=P\Lambda,\qquad P^{-1}AP=\Lambda.
$$
反过来，若上式成立，$P$ 的列就是一组特征向量基。在这组基下，各坐标独立地乘上对应的特征值，例如 $(x,y,z)\mapsto(\lambda_1x,\lambda_2y,\lambda_3z)$。

![特征基下的坐标轴变换](assets/notes/linear-algebra/linear-algebra-eigenbasis-axes.webp)

> **例题43：对称的二阶矩阵**
>
> 对 $A=\begin{pmatrix}a&b\\b&a\end{pmatrix}$，取 $v_1=(1,1)^{\mathsf T}$、$v_2=(1,-1)^{\mathsf T}$，有 $Av_1=(a+b)v_1$、$Av_2=(a-b)v_2$。令 $P$ 以 $v_1,v_2$ 为列，便有
> $$ P^{-1}AP=\begin{pmatrix}a+b&0\\0&a-b\end{pmatrix}. $$

> **例题44：求三阶对称矩阵的特征值与特征向量**
>
> 设 $A=\begin{pmatrix}2&1&0\\1&3&1\\0&1&2\end{pmatrix}$。按第一行展开，
> $$ \begin{aligned} p_A(\lambda) &=(\lambda-2)\bigl((\lambda-3)(\lambda-2)-1\bigr)-(\lambda-2)\\ &=(\lambda-1)(\lambda-2)(\lambda-4). \end{aligned} $$
> 分别解 $(\lambda I-A)(x,y,z)^{\mathsf T}=0$：
>
> 1. $\lambda=1$。第一行给出 $-x-y=0$，第三行给出 $-y-z=0$，所以 $y=-x$、$z=x$。第二行 $-x-2y-z=0$ 自动满足。取 $x=1$，得到 $(1,-1,1)^{\mathsf T}$。
> 2. $\lambda=2$。第一、三行给出 $y=0$，第二行 $-x-y-z=0$ 给出 $z=-x$。取 $x=1$，得到 $(1,0,-1)^{\mathsf T}$。
> 3. $\lambda=4$。第一、三行分别给出 $2x-y=0$、$-y+2z=0$，所以 $y=2x$、$z=x$，第二行 $-x+y-z=0$ 也成立。取 $x=1$，得到 $(1,2,1)^{\mathsf T}$。
>
> 所以
> $$ P=\begin{pmatrix}1&1&1\\-1&0&2\\1&-1&1\end{pmatrix}, \qquad P^{-1}AP=\operatorname{diag}(1,2,4). $$
> 三个特征向量互相垂直。分别除以 $\sqrt3,\sqrt2,\sqrt6$，就得到正交矩阵 $Q$ 的三列，且 $Q^{-1}=Q^{\mathsf T}$、$Q^{\mathsf T}AQ=\operatorname{diag}(1,2,4)$。

> **例题45：对角化三阶上三角矩阵**
>
> 设 $A=\begin{pmatrix}2&0&1\\0&2&1\\0&0&3\end{pmatrix}$。其特征多项式为 $(\lambda-2)^2(\lambda-3)$。
>
> 手稿按两次齐次方程求基：
> $$ \begin{aligned} (A-2I)\begin{pmatrix}x\\y\\z\end{pmatrix} &=\begin{pmatrix}0&0&1\\0&0&1\\0&0&1\end{pmatrix} \begin{pmatrix}x\\y\\z\end{pmatrix} =\begin{pmatrix}z\\z\\z\end{pmatrix}=0,\\ (A-3I)\begin{pmatrix}x\\y\\z\end{pmatrix} &=\begin{pmatrix}-1&0&1\\0&-1&1\\0&0&0\end{pmatrix} \begin{pmatrix}x\\y\\z\end{pmatrix} =\begin{pmatrix}-x+z\\-y+z\\0\end{pmatrix}=0. \end{aligned} $$
> 第一式给出 $z=0$，其余两个分量自由，故 $E_2=\operatorname{span}(e_1,e_2)$。第二式给出 $x=y=z$，故 $E_3=\operatorname{span}((1,1,1)^{\mathsf T})$。两空间的维数分别为 $2$ 和 $1$，与代数重数相符。取
> $$ P=\begin{pmatrix}1&0&1\\0&1&1\\0&0&1\end{pmatrix},\qquad \Lambda=\operatorname{diag}(2,2,3). $$
> 按列核对 $AP=P\Lambda$ 即可。

### 5.4 零化多项式与最小多项式
**Annihilating and Minimal Polynomials**

满足 $f(A)=0$ 的非零多项式 $f$ 称为 $A$ 的**零化多项式（annihilating polynomial）**。由矩阵空间的有限维性，$I,A,\ldots,A^{n^2}$ 线性相关，故必有这样的多项式。其中首一且次数最小的称为**最小多项式（minimal polynomial）**，记为 $m_A(t)$。若用 $m_A$ 除另一个零化多项式，余式也满足 $r(A)=0$。由最小性，余式只能为零，所以 $m_A$ 整除每个零化多项式，且首一最小多项式唯一。

> **无重根的零化多项式**
>
> 若互异的 $\lambda_1,\ldots,\lambda_k\in\mathbb F$ 满足 $\prod_{i=1}^k(A-\lambda_i I)=0$，则
> $$ \mathbb F^n=\bigoplus_{i=1}^k\ker(A-\lambda_iI). $$
> 因此 $A$ 可对角化。有些 $\lambda_i$ 可以只给出零子空间。反过来，对角化后对所有不同的特征值取同样的乘积，结果必为零。因此 $A$ 可在 $\mathbb F$ 上对角化，当且仅当 $m_A(t)$ 在 $\mathbb F$ 上可分解为互异的一次因子的乘积。

> **证明无重根的零化多项式判据**
>
> 对每个 $i$，令
> $$ p_i(t)=\prod_{j\ne i}\frac{t-\lambda_j}{\lambda_i-\lambda_j}. $$
> 多项式 $\sum_i p_i(t)-1$ 次数至多为 $k-1$，却在 $k$ 个互异的点上为零，故 $\sum_i p_i(t)=1$。于是任意 $v$ 可写成 $\sum_i p_i(A)v$，其中 $(A-\lambda_iI)p_i(A)v=0$。不同特征值给出的特征空间之和为直和，因而分解唯一。这里的条件是各根互异，若零化多项式有重根，还要检查相应特征空间的维数。一般子空间的两两交仅含零向量还不足以保证三个或更多子空间的和是直和，例如 $\operatorname{span}(e_1)$、$\operatorname{span}(e_2)$ 和 $\operatorname{span}(e_1+e_2)$。

> **例题46：由 $A^2+2A=3I$ 证明可对角化**
>
> 设 $A$ 为实方阵。若 $Av=\lambda v$、$v\ne0$，则 $\lambda^2+2\lambda=3$，所以候选特征值为 $-3,1$。由 $(A-I)(A+3I)=0$，任意 $v\in\mathbb R^n$ 都有分解
> $$ v=\underbrace{\frac{(I-A)v}{4}}_{\in\ker(A+3I)} +\underbrace{\frac{(A+3I)v}{4}}_{\in\ker(A-I)}. $$
> 两项的公式来自 $I=\frac14(A+3I)-\frac14(A-I)$。两个零空间的交为 $\{0\}$，因此可以拼出一组特征向量基。
>
> **秩—零度法。** 由 $\operatorname{range}(A+3I)\subseteq\ker(A-I)$，得
> $$ n-\dim\ker(A+3I)\ \le\ \dim\ker(A-I). $$
> 再由直和，其维数之和至多为 $n$，故恰为 $n$。

> **例题47：三个候选特征值的分解**
>
> 若 $(A-I)(A-2I)(A-3I)=0$，则 $(A-2I)(A-3I)v$ 属于 $\ker(A-I)$。同理，分别去掉 $A-2I$、$A-3I$ 所得的乘积将 $v$ 送入另外两个零空间。设三个积的系数分别为 $a,b,c$，比较 $t^2,t,1$ 的系数，
> $$ \begin{pmatrix} 1&1&1\\ -5&-4&-3\\ 6&3&2 \end{pmatrix} \begin{pmatrix}a\\ b\\ c\end{pmatrix} =\begin{pmatrix}0\\0\\1\end{pmatrix}, \qquad (a,b,c)=\bigl(\tfrac12,-1,\tfrac12\bigr). $$
> 于是
> $$ 1=\tfrac12(t-2)(t-3)-(t-1)(t-3)+\tfrac12(t-1)(t-2). $$
> 将 $t$ 换成 $A$ 后作用于 $v$，便得到三个特征空间中的分量。

### 5.5 矩阵幂与人口迁移
**Matrix Powers and Population Dynamics**

> **例题48：两地人口的长期分布**
>
> 设 $u_k=(a_k,b_k)^{\mathsf T}$ 记录第 $k$ 期两地人口。每期第一地人口的 $40\%$ 迁往第二地，第二地人口的 $10\%$ 迁往第一地，因此
> $$ u_{k+1}=Mu_k,\qquad M=\begin{pmatrix}0.6&0.1\\0.4&0.9\end{pmatrix}. $$
> 两列的和均为 $1$，故总人口 $N=a_0+b_0$ 保持不变。稳定时两地迁出数相等，即 $0.4a=0.1b$，由 $a+b=N$ 得 $a=0.2N$、$b=0.8N$。
>
> 也可由 $p_M(t)=(t-1)(t-\tfrac12)$ 求得特征值和对应特征向量。
> $$ \lambda_1=1,\quad v_1=(0.2,0.8)^{\mathsf T},\qquad \lambda_2=\tfrac12,\quad v_2=(1,-1)^{\mathsf T}. $$
> 分解初始向量可得
> $$ u_0=Nv_1+(0.8a_0-0.2b_0)v_2 =Nv_1+(a_0-0.2N)v_2. $$
> 因此 $u_k=Nv_1+2^{-k}(a_0-0.2N)v_2$。第二项描述两地相对稳定比例的偏差，每一期减半，最终趋于稳定分布 $(0.2N,0.8N)^{\mathsf T}$。

## 6. 正交矩阵与二次型
**Orthogonal Matrices and Quadratic Forms**

> **课时与教材**
>
> **课时：** `1127`（续稿第 2 页注明）。
> **教材：** Axler 4E §6A–6C，pp.182–226（Gram–Schmidt 见 §6B，pp.197–210）。谱定理见 §7B，pp.243–250，等距变换见 §7D，pp.258–269，奇异值分解见 §7E，pp.270–279，二次型见 §9A，pp.341–345。
> **页序对照：** 续稿第 1 页的配图及第 2 页见 6.1 标准正交基与正交矩阵，第 3 页和第 4 页开头见 6.2 Gram–Schmidt 正交化。第 1 页的二次型和第 4 页后半见 6.3 正交对角化与二次型，第 4 页的顺时针旋转例也归第 6.1 节。第 5 页复习见 A.5 正交性、谱定理与转置复习，其中伴随与转置另见 3.10 转置与运算性质。第 6 页的 Gram 矩阵见第 6.1 节，SVD 见 6.4 奇异值分解初步。

### 6.1 标准正交基与正交矩阵
**Orthonormal Bases and Orthogonal Matrices**

对 $u,v\in\mathbb R^n$，标准内积是**点积（dot product）**
$$
\langle u,v\rangle=u\cdot v=u^{\mathsf T}v=\sum_{i=1}^n u_iv_i,
\qquad
\|v\|=\sqrt{v^{\mathsf T}v}.
$$
$u^{\mathsf T}v=0$ 时称 $u$ 与 $v$ **正交（orthogonal）**。对非零 $u\in\mathbb R^3$，$u^\perp=\{w:u^{\mathsf T}w=0\}$ 是过原点的平面，$u$ 是它的法向量。

![正交补空间平面示意](assets/notes/linear-algebra/linear-algebra-orthogonal-complement-plane.webp)

由两两正交且长度为 $1$ 的向量组成的基称为**标准正交基（orthonormal basis）**，也称单位正交基。对实矩阵 $A=(a_1\ \cdots\ a_n)\in\mathbb R^{m\times n}$，这些列的**Gram 矩阵（Gram matrix）** 为
$$
G=A^{\mathsf T}A,\qquad G_{ij}=a_i^{\mathsf T}a_j.
$$
$G=I_n$ 当且仅当这些列构成标准正交向量组。若 $m=n$，它们也构成 $\mathbb R^n$ 的标准正交基。

> **正交矩阵判别**
>
> 对实方阵 $Q=(q_1\ \cdots\ q_n)$，以下条件等价。满足它们的 $Q$ 称为**正交矩阵（orthogonal matrix）**。
> $$ Q^{\mathsf T}Q=I \quad\Longleftrightarrow\quad Q^{-1}=Q^{\mathsf T} \quad\Longleftrightarrow\quad q_i^{\mathsf T}q_j= \begin{cases} 1,&i=j,\\ 0,&i\ne j. \end{cases} $$
> 因而 $Q^{\mathsf T}$ 也正交，$Q$ 的各行亦构成标准正交基。

> **例题49：由三个标准正交向量构造矩阵**
>
> 检查 $\mathbb R^3$ 中的三个列向量
> $$ q_1=\begin{pmatrix}1\\0\\0\end{pmatrix},\qquad q_2=\begin{pmatrix}0\\1/\sqrt2\\1/\sqrt2\end{pmatrix},\qquad q_3=\begin{pmatrix}0\\1/\sqrt2\\-1/\sqrt2\end{pmatrix}. $$
> $q_1$ 与另外两列正交，$q_2^{\mathsf T}q_3=\tfrac12-\tfrac12=0$，且三列的长度均为 $1$，所以它们构成 $\mathbb R^3$ 的标准正交基。将它们排成 $Q$，按手稿将这两个矩阵相乘。
> $$ Q^{\mathsf T}Q=Q^2= \begin{pmatrix} 1&0&0\\0&1/\sqrt2&1/\sqrt2\\0&1/\sqrt2&-1/\sqrt2 \end{pmatrix} \begin{pmatrix} 1&0&0\\0&1/\sqrt2&1/\sqrt2\\0&1/\sqrt2&-1/\sqrt2 \end{pmatrix}=I_3. $$
> 这里 $Q^{\mathsf T}=Q$，所以连续作用两次回到原向量。$\det Q=-1$，这个例子反转取向，是关于一个平面的反射。一般的正交矩阵由 $Q^{\mathsf T}$ 撤销其作用。

> **正交矩阵保持内积、长度和夹角**
>
> 对 $u,v\in\mathbb R^n$，$(Qu)^{\mathsf T}(Qv)=u^{\mathsf T}v$ 且 $\|Qv\|=\|v\|$。若 $u,v$ 都非零，$Qu,Qv$ 的夹角与 $u,v$ 的夹角相同。

> **证明保持内积、长度和夹角**
>
> $$ (Qu)^{\mathsf T}(Qv)=u^{\mathsf T}(Q^{\mathsf T}Q)v=u^{\mathsf T}v. $$
> 取 $u=v$，得到 $\|Qv\|^2=\|v\|^2$。对非零 $u,v$，夹角的余弦为 $u^{\mathsf T}v/(\|u\|\|v\|)$，分子和分母在施加 $Q$ 后都相同。

由 $(\det Q)^2=\det(Q^{\mathsf T}Q)=1$，得 $\det Q=\pm1$。在平面中，$\det Q=1$ 对应旋转，$\det Q=-1$ 对应过原点的轴反射。

> **例题50：逆时针旋转与关于横轴的反射**
>
> 验证下列矩阵的正交性，并写出它们的几何作用。
> $$ R=\begin{pmatrix}0&-1\\1&0\end{pmatrix},\qquad F=\begin{pmatrix}1&0\\0&-1\end{pmatrix}. $$
> 两者的列都构成标准正交基，故 $R^{\mathsf T}R=F^{\mathsf T}F=I_2$。$R(x,y)^{\mathsf T}=(-y,x)^{\mathsf T}$，是逆时针旋转 $90^\circ$，$\det R=1$。$F(x,y)^{\mathsf T}=(x,-y)^{\mathsf T}$，是关于 $x$ 轴的反射，$\det F=-1$。
>
> ![二维旋转与反射正交变换](assets/notes/linear-algebra/linear-algebra-rotation-reflection.webp)

> **例题51：顺时针旋转的特征值**
>
> 设 $A=\begin{pmatrix}0&1\\-1&0\end{pmatrix}=R^{\mathsf T}$。它将 $(x,y)^{\mathsf T}$ 映为 $(y,-x)^{\mathsf T}$，即顺时针旋转 $90^\circ$。由特征多项式求它的特征值。
> $$ p_A(\lambda)= \begin{vmatrix}\lambda&-1\\1&\lambda\end{vmatrix}=\lambda^2+1. $$
> 因而 $\lambda_1=i=e^{i\pi/2}$、$\lambda_2=-i=e^{-i\pi/2}$，在实数域没有特征值。逆时针的 $R$ 也有相同的共轭根，旋转方向由矩阵在有向平面上的作用确定。

**补充说明复特征值的几何意义。** 若实正交矩阵 $Q$ 满足 $Qz=\lambda z$（$z\in\mathbb C^n$ 非零），用 $z^*=\overline z^{\mathsf T}$ 表示共轭转置，则
$$
z^*z=(Qz)^*(Qz)=|\lambda|^2z^*z
$$
给出 $|\lambda|=1$，故纯虚特征值只能是 $\pm i$。一般的实矩阵若有非实特征值 $a+bi$，把相应的特征向量写成 $p-iq$，比较实部与虚部得 $Ap=ap+bq$、$Aq=-bp+aq$。$p,q$ 线性无关，否则可取这个非实特征值的实特征向量。因此在不变平面的基 $(p,q)$ 中，矩阵为 $\begin{pmatrix}a&-b\\ b&a\end{pmatrix}$，即旋转与缩放的二维块，缩放因子为 $\sqrt{a^2+b^2}$。当 $a=0$ 时，块中的旋转角为 $\pm90^\circ$。这个描述相对于基 $(p,q)$。对正交矩阵，由 $z^{\mathsf T}z=\lambda^2 z^{\mathsf T}z$ 和 $\lambda^2\ne1$ 还得到 $z^{\mathsf T}z=0$，即 $\|p\|=\|q\|$、$p^{\mathsf T}q=0$，从而它在该平面上确为保持欧氏长度的旋转。

### 6.2 Gram–Schmidt 正交化
**The Gram–Schmidt Procedure**

给定线性无关的 $u_1,\ldots,u_k\in\mathbb R^n$，先构造两两正交的 $w_1,\ldots,w_k$，再逐个归一化为 $q_1,\ldots,q_k$。每取到第 $j$ 个向量，前 $j$ 个新向量张成的空间仍与原来相同。

**前两个向量。** 令 $w_1=u_1$，试取 $w_2=u_2+au_1$。由 $w_2\perp w_1$，
$$
\begin{aligned}
0&=u_1^{\mathsf T}(u_2+au_1)=u_1^{\mathsf T}u_2+a\,u_1^{\mathsf T}u_1,\\
a&=-\frac{u_1^{\mathsf T}u_2}{u_1^{\mathsf T}u_1},\qquad
w_2=u_2-\frac{u_1^{\mathsf T}u_2}{u_1^{\mathsf T}u_1}u_1.
\end{aligned}
$$
图中从 $u_2$ 减去它在 $\operatorname{span}(u_1)$ 上的投影，剩下的 $w_2$ 垂直于 $u_1$。

![Gram-Schmidt 正交化投影示意](assets/notes/linear-algebra/linear-algebra-gram-schmidt-projection.webp)

用列矩阵可写成手稿中的上三角变换，再分别调整两列的长度。
$$
\begin{aligned}
(w_1\ w_2)&=(u_1\ u_2)
\begin{pmatrix}
1&-\dfrac{u_1^{\mathsf T}u_2}{u_1^{\mathsf T}u_1}\\
0&1
\end{pmatrix},\\
(q_1\ q_2)&=(w_1\ w_2)
\begin{pmatrix}
1/\|w_1\|&0\\0&1/\|w_2\|
\end{pmatrix}.
\end{aligned}
$$

**第三个向量。** 试取 $w_3=u_3+aw_2+bw_1$。左乘 $w_1^{\mathsf T}$ 时，$aw_2$ 一项因为 $w_1^{\mathsf T}w_2=0$ 消失。左乘 $w_2^{\mathsf T}$ 时，$bw_1$ 一项同样消失，因此
$$
\begin{aligned}
0&=w_1^{\mathsf T}u_3+b\,w_1^{\mathsf T}w_1,\qquad
b=-\frac{w_1^{\mathsf T}u_3}{w_1^{\mathsf T}w_1},\\
0&=w_2^{\mathsf T}u_3+a\,w_2^{\mathsf T}w_2,\qquad
a=-\frac{w_2^{\mathsf T}u_3}{w_2^{\mathsf T}w_2}.
\end{aligned}
$$

> **Gram–Schmidt 递推**
>
> 若 $u_1,\ldots,u_k$ 线性无关，则对 $j=1,\ldots,k$ 依次计算
> $$ w_j=u_j-\sum_{i<j}\frac{w_i^{\mathsf T}u_j}{w_i^{\mathsf T}w_i}\,w_i =u_j-\sum_{i<j}(q_i^{\mathsf T}u_j)q_i, \qquad q_j=\frac{w_j}{\|w_j\|}. $$
> 第一步的和为空。各 $w_j$ 非零且两两正交，各 $q_j$ 为单位向量。对每个 $j$，$\operatorname{span}(q_1,\ldots,q_j)=\operatorname{span}(u_1,\ldots,u_j)$。

> **证明递推的正交性和张成空间**
>
> 假设前 $j-1$ 个 $q_i$ 已标准正交。对 $\ell<j$，用 $q_\ell^{\mathsf T}$ 左乘 $w_j$，求和只剩 $i=\ell$ 的一项，因此 $q_\ell^{\mathsf T}w_j=q_\ell^{\mathsf T}u_j-q_\ell^{\mathsf T}u_j=0$。若 $w_j=0$，则 $u_j$ 落在前 $j-1$ 个 $q_i$ 的张成空间中，由归纳假设也落在 $\operatorname{span}(u_1,\ldots,u_{j-1})$，与线性无关矛盾。由 $u_j=w_j+\sum_{i<j}(q_i^{\mathsf T}u_j)q_i$，两边加入的新方向张成同一空间，归一化也保持这一空间。

> **例题52：正交化 $(1,1)^{\mathsf T}$ 与 $(1,0)^{\mathsf T}$**
>
> 取 $u_1=(1,1)^{\mathsf T}$、$u_2=(1,0)^{\mathsf T}$。先计算
> $$ w_1=\begin{pmatrix}1\\1\end{pmatrix},\qquad w_2=\begin{pmatrix}1\\0\end{pmatrix}-\frac12\begin{pmatrix}1\\1\end{pmatrix} =\begin{pmatrix}\tfrac12\\-\tfrac12\end{pmatrix}. $$
> $\|w_1\|=\sqrt2$、$\|w_2\|=1/\sqrt2$，归一化得到
> $$ q_1=\frac1{\sqrt2}\begin{pmatrix}1\\1\end{pmatrix},\qquad q_2=\frac1{\sqrt2}\begin{pmatrix}1\\-1\end{pmatrix}. $$
> $q_1^{\mathsf T}q_2=0$，且两者的长度均为 $1$，所以它们构成 $\mathbb R^2$ 的标准正交基。

### 6.3 正交对角化与二次型
**Orthogonal Diagonalization and Quadratic Forms**

> **实对称矩阵的特征值**
>
> 若 $A$ 为实对称矩阵，则它在 $\mathbb C$ 中的每个特征值都是实数，不同特征值的特征空间彼此正交。

> **证明特征值为实数与特征空间正交**
>
> 允许 $z\in\mathbb C^n$，设 $Az=\lambda z$、$z\ne0$，记 $z^*=\overline z^{\mathsf T}$。由 $A$ 实对称，$A^*=\overline A^{\mathsf T}=A$，所以
> $$ z^*Az=\lambda z^*z,\qquad \overline{z^*Az}=(z^*Az)^*=z^*A^*z=z^*Az. $$
> 因此 $z^*Az$ 为实数，而 $z^*z=\sum_i|z_i|^2>0$，故 $\lambda=z^*Az/(z^*z)\in\mathbb R$。写 $z=u+iv$，得 $Au=\lambda u$、$Av=\lambda v$，取其中非零者即可得到实特征向量。
>
> 对实特征向量 $u,v$，若 $Au=\lambda u$、$Av=\mu v$，则
> $$ \lambda u^{\mathsf T}v=(Au)^{\mathsf T}v=u^{\mathsf T}Av=\mu u^{\mathsf T}v. $$
> 当 $\lambda\ne\mu$ 时，$u^{\mathsf T}v=0$。

> **例题53：求实对称二阶矩阵的特征值**
>
> 设 $A=\begin{pmatrix}2&1\\1&3\end{pmatrix}$。按手稿展开行列式。
> $$ p_A(\lambda)= \begin{vmatrix}\lambda-2&-1\\-1&\lambda-3\end{vmatrix} =(\lambda-2)(\lambda-3)-1=\lambda^2-5\lambda+5. $$
> 因而 $\lambda_{1,2}=(5\pm\sqrt5)/2$，均为实数。这里 $\det A=5$，故 $A$ 不是正交矩阵，也不是旋转。实特征值本身无法判定是否为旋转，例如旋转 $180^\circ$ 的矩阵 $-I_2$ 就有实特征值。

> **实对称矩阵的正交对角化**
>
> 实方阵 $A$ 可写成 $A=Q\Lambda Q^{\mathsf T}$，其中 $Q$ 正交、$\Lambda$ 为实对角矩阵，当且仅当 $A^{\mathsf T}=A$。

> **证明实对称矩阵的正交对角化**
>
> **必要性。** 若 $A=Q\Lambda Q^{\mathsf T}$，则 $A^{\mathsf T}=Q\Lambda^{\mathsf T}Q^{\mathsf T}=Q\Lambda Q^{\mathsf T}=A$。
>
> **充分性。** 特征多项式在 $\mathbb C$ 中有根，由上面的结论可取实单位特征向量 $q_1$，对应特征值 $\lambda$。按手稿的上三角化思路，用标准正交基补全 $q_1$ 并排成 $Q_1$。由于 $Aq_1=\lambda q_1$，有
> $$ Q_1^{\mathsf T} A Q_1=\begin{pmatrix}\lambda & b^{\mathsf T}\\0 & B\end{pmatrix}. $$
> 右侧仍然对称，故 $b=0$ 且 $B$ 实对称。对 $B$ 重复这一步，直到得到对角矩阵。各步都是正交相似，合起来给出 $Q^{\mathsf T}AQ=\Lambda$。

实际求 $Q$ 时，可分别在每个特征空间选一组标准正交基，再按特征值顺序合并。若某个特征空间的维数大于 $1$，可在其中做 Gram–Schmidt，所得向量仍属于该特征空间。

二次型的交叉项 $c_{ij}x_ix_j$ 对应对称矩阵中的 $A_{ij}=A_{ji}=c_{ij}/2$。按 $x=Qy$ 换坐标，便有
$$
x^{\mathsf T}Ax=y^{\mathsf T}(Q^{\mathsf T}AQ)y
=\sum_{i=1}^n\lambda_i y_i^2 .
$$
若要求坐标变换为旋转，可以在 $\det Q=-1$ 时将一列乘以 $-1$，这样 $\det Q=1$ 且对角结果不变。

> **例题54：用旋转化简三元二次型**
>
> 设 $f(x)=2x_1^2+x_1x_2+3x_1x_3+5x_2^2+6x_2x_3+3x_3^2$，则
> $$ f(x)=x^{\mathsf T}Ax,\qquad A=\begin{pmatrix} 2&\tfrac12&\tfrac32\\ \tfrac12&5&3\\ \tfrac32&3&3 \end{pmatrix}. $$
> 其特征值 $\lambda_1<\lambda_2<\lambda_3$ 是 $\lambda^3-10\lambda^2+\tfrac{39}{2}\lambda-\tfrac92=0$ 的三个根，约为 $0.26612,\,2.26358,\,7.47030$。可取 $A-\lambda I$ 前两行的叉积
> $$ w(\lambda)=\left(\tfrac32\lambda-6,\ 3\lambda-\tfrac{21}{4},\ (2-\lambda)(5-\lambda)-\tfrac14\right)^{\mathsf T} $$
> 作为对应特征向量。令 $Q$ 的第 $i$ 列为 $w(\lambda_i)/\|w(\lambda_i)\|$，再按需要翻转一列的符号，使 $\det Q=1$。于是只作旋转便得到 $f=\lambda_1y_1^2+\lambda_2y_2^2+\lambda_3y_3^2$。

### 6.4 奇异值分解初步
**Introduction to Singular Value Decomposition**

> **奇异值分解（SVD）**
>
> 对任意实矩阵 $A\in\mathbb R^{m\times n}$，存在正交矩阵 $U\in\mathbb R^{m\times m}$、$V\in\mathbb R^{n\times n}$ 及矩形对角矩阵 $\Sigma\in\mathbb R^{m\times n}$，使
> $$ A=U\Sigma V^{\mathsf T},\qquad \Sigma_{ii}=\sigma_i\ge0\quad(1\le i\le\min(m,n)). $$
> $\sigma_i$ 称为**奇异值（singular values）**，通常按从大到小排列。

几何上，手稿用二维的单位圆说明分解的三个步骤。

1. $V^{\mathsf T}$ 正交变换，把 $v_i$ 送到标准坐标方向 $e_i$。
2. $\Sigma$ 沿坐标轴伸缩，把 $e_i$ 送到 $\sigma_i e_i$。
3. $U$ 正交变换，把 $\sigma_i e_i$ 送到 $\sigma_i u_i$，这些是输出椭圆的半轴向量。

![SVD 将单位圆映射为椭圆](assets/notes/linear-algebra/linear-algebra-svd-unit-circle.webp)

图中 $\sigma_1>\sigma_2>0$。若在二维有 $\sigma_i=0$，对应方向被压为零，单位圆的像随之退化。

**补充求法。** 由 $A^{\mathsf T}A=V\Sigma^{\mathsf T}\Sigma V^{\mathsf T}$，可用 Gram 矩阵 $A^{\mathsf T}A$ 求右奇异向量 $v_i$，并对其特征值开平方得到 $\sigma_i$（若 $n>m$，多出的零值对应 $\Sigma$ 的零列）。对 $\sigma_i>0$，左奇异向量可取 $u_i=Av_i/\sigma_i$。

## 7. 线性方程组
**Systems of Linear Equations**

> **课时与教材**
>
> **教材** Axler 4E §3B（核、像与线性映射基本定理，印刷 pp.59–68）、§3C（矩阵与秩，印刷 pp.69–81）。
> **讲义页序** PDF pp.4–26 见 7.1 增广矩阵与高斯消元，pp.27–37 见 7.2 秩、主元与零空间的基，pp.38–45 见 7.3 非齐次方程组的通解，pp.46–54 见 7.4 秩与相容性。
> **正文对照** 3.5 线性映射基本定理、3.6 非齐次方程的解集、3.9 列秩、行秩与列—行分解。

### 7.1 增广矩阵与高斯消元
**Augmented Matrices and Gaussian Elimination**

设 $A\in\mathbb F^{m\times n}$、$x\in\mathbb F^n$、$b\in\mathbb F^m$。$Ax=b$ 表示含 $m$ 个方程、$n$ 个未知数的线性方程组。有至少一个解时，称方程组**相容（consistent）**，即 $b\in\operatorname{range}A$。把 $b$ 放到 $A$ 右边得到**增广矩阵（augmented matrix）** $[A\mid b]$。每行对应一个方程，竖线右边是常数项。

#### 初等行变换与等价方程组

初等行变换作用于整行，增广列也随之改变。

1. 交换两行 $R_i\leftrightarrow R_j$。
2. 将一行乘以非零标量 $R_i\leftarrow cR_i$，其中 $c\ne0$。
3. 将另一行的倍数加到一行上 $R_i\leftarrow R_i+cR_j$，其中 $i\ne j$。

> **初等行变换保持解集**
>
> 对 $[A\mid b]$ 作初等行变换，所得方程组与原方程组有完全相同的解。

> **证明行变换前后的方程组等价**
>
> 变换后的每个方程都是原方程的线性组合，因此原方程组的解满足新方程组。三类操作可分别通过再次交换两行、乘以 $1/c$、执行 $R_i\leftarrow R_i-cR_j$ 来撤销。因此新方程组的解也满足原方程组。

对系数列做列变换通常会改变未知量之间的对应关系，直接按原未知量的次序读取得到的解可能改变。

> **例题55 鸡兔同笼**
>
> 鸡兔共 $8$ 只，共有 $22$ 条腿。设鸡有 $x_1$ 只、兔有 $x_2$ 只，则
>
> $$ \begin{pmatrix}1&1\\2&4\end{pmatrix}\binom{x_1}{x_2}=\binom{8}{22}, \qquad \left[\begin{array}{cc|c}1&1&8\\2&4&22\end{array}\right] \xrightarrow{R_2\leftarrow R_2-2R_1} \left[\begin{array}{cc|c}1&1&8\\0&2&6\end{array}\right]. $$
>
> 第二行给出 $2x_2=6$。将 $x_2=3$ 代回第一行得 $x_1=5$，所以鸡有 $5$ 只，兔有 $3$ 只。

#### 行阶梯形与回代

**行阶梯形（row echelon form）**满足两个条件。

1. 所有零行位于非零行下方。
2. 从上到下，各非零行的首个非零元严格向右移动。每行的这个首个非零元称为**主元（pivot）**。

例如 $\begin{pmatrix}1&2&3&1\\0&0&2&4\\0&0&0&0\end{pmatrix}$ 的主元分别在第 $1$、$3$ 列。

**高斯消元（Gaussian elimination）**按以下顺序进行。

1. 在尚未处理的行中，找到含非零元的最左列，交换行把该列的某个非零元移到下一主元位置。
2. 用主元所在行消去主元下方的同列元素。
3. 转到下方的行和右侧的列重复。剩余行全为零或已无剩余行时停止。
4. 若方程组相容，从最下面的非零方程往上回代。

> **行阶梯形的存在性**
>
> 每个矩阵都可以通过初等行变换化为行阶梯形。

> **证明高斯消元得到行阶梯形**
>
> 每轮选取剩余行中含非零元的最左列，并把该主元下方的元素消为零。下一轮只能在更下方的行和更右侧的列选主元，已处理过的主元列下方保持为零。矩阵的行列数有限，过程必在有限步内结束。结束时余下的零行全在底部，各主元从上到下严格右移。

> **例题56 消元后回代**
>
> 解 $x+2y=3$、$3x+4y=7$。
>
> $$ \left[\begin{array}{cc|c}1&2&3\\3&4&7\end{array}\right] \xrightarrow{R_2\leftarrow R_2-3R_1} \left[\begin{array}{cc|c}1&2&3\\0&-2&-2\end{array}\right]. $$
>
> 从第二行得 $y=1$，回代第一行得 $x=1$。

> **例题57 交换行选主元**
>
> 解 $x_2=1$、$x_1+x_2=3$。第一列顶部是零，可以交换两行。
>
> $$ \left[\begin{array}{cc|c}0&1&1\\1&1&3\end{array}\right] \xrightarrow{R_1\leftrightarrow R_2} \left[\begin{array}{cc|c}1&1&3\\0&1&1\end{array}\right]. $$
>
> 得 $x_2=1$，再回代得 $x_1=2$。

> **例题58 三元方程组**
>
> 解 $x+y+z=6$、$2x+y+z=7$、$x+2y+z=8$。先作 $R_2\leftarrow R_2-2R_1$ 和 $R_3\leftarrow R_3-R_1$，再交换第 $2$、$3$ 行并作 $R_3\leftarrow R_3+R_2$。
>
> $$ \left[\begin{array}{ccc|c}1&1&1&6\\2&1&1&7\\1&2&1&8\end{array}\right] \longrightarrow \left[\begin{array}{ccc|c}1&1&1&6\\0&-1&-1&-5\\0&1&0&2\end{array}\right] \longrightarrow \left[\begin{array}{ccc|c}1&1&1&6\\0&1&0&2\\0&0&-1&-3\end{array}\right]. $$
>
> 由下往上得到 $z=3$、$y=2$、$x=6-2-3=1$。

#### 主元变量、自由变量与简化行阶梯形

方程组相容时，主元所在的系数列对应**主元变量（pivot variable）**，其余系数列对应**自由变量（free variable）**。自由变量可以任取 $\mathbb F$ 中的值，回代后唯一确定主元变量。

**简化行阶梯形（reduced row echelon form，RREF）**要求每个主元为 $1$，且主元所在列的其余元素全为零。**高斯–若尔当消元（Gauss–Jordan elimination）**在高斯消元的基础上把主元归一，并消去主元上方的同列元素，这样各主元变量可以直接读出。

> **例题59 一个自由变量**
>
> 求 $x_1+x_2+x_3=2$、$x_2-x_3=1$ 的所有解。主元变量为 $x_1,x_2$。令 $x_3=t$，则 $x_2=1+t$、$x_1=1-2t$，所以
>
> $$ x=\begin{pmatrix}1\\1\\0\end{pmatrix} +t\begin{pmatrix}-2\\1\\1\end{pmatrix},\qquad t\in\mathbb F. $$
>
> 也可继续消元至简化行阶梯形。作 $R_1\leftarrow R_1-R_2$ 后，直接从第一行读出 $x_1+2x_3=1$。
>
> $$ \left[\begin{array}{ccc|c}1&1&1&2\\0&1&-1&1\end{array}\right] \longrightarrow \left[\begin{array}{ccc|c}1&0&2&1\\0&1&-1&1\end{array}\right]. $$

> **例题60 用行变换找出主元变量**
>
> 解 $x+y+z=2$、$2x+y+z=3$。先作 $R_2\leftarrow R_2-R_1$ 并交换两行，再作 $R_2\leftarrow R_2-R_1$。
>
> $$ \left[\begin{array}{ccc|c}1&1&1&2\\2&1&1&3\end{array}\right] \longrightarrow \left[\begin{array}{ccc|c}1&0&0&1\\1&1&1&2\end{array}\right] \longrightarrow \left[\begin{array}{ccc|c}1&0&0&1\\0&1&1&1\end{array}\right]. $$
>
> 主元变量为 $x,y$，令自由变量 $z=t$，得到 $(x,y,z)=(1,1,0)+t(0,-1,1)$，其中 $t\in\mathbb F$。也可直接从第二个方程减去第一个方程的两倍，得 $-y-z=-1$，再回代得 $x=1$。

#### 矛盾行与齐次系统

行 $[0\ \cdots\ 0\mid c]$ 在 $c\ne0$ 时表示 $0=c$，称为**矛盾行（contradictory row）**。当 $c=0$ 时，该行表示 $0=0$，没有增加约束。

> **从行阶梯形判断解的个数**
>
> 1. 有矛盾行，方程组无解。
> 2. 无矛盾行且没有自由变量，方程组有唯一解。
> 3. 无矛盾行且有自由变量，方程组有无穷多解。

> **证明回代判据**
>
> 矛盾行不可能被任何 $x$ 满足。若没有矛盾行，每个非零行都有一个系数主元。任取自由变量的值后，从最后一个非零行开始回代，各主元变量由对应方程唯一确定。没有自由变量就只有这一组解。有自由变量时，改变任一个自由坐标就得到不同的解，而 $\mathbb R$ 和 $\mathbb C$ 都有无穷多个标量。

> **例题61 识别矛盾行**
>
> 判断 $x+y=1$、$2x+2y=3$ 是否相容。
>
> $$ \left[\begin{array}{cc|c}1&1&1\\2&2&3\end{array}\right] \xrightarrow{R_2\leftarrow R_2-2R_1} \left[\begin{array}{cc|c}1&1&1\\0&0&1\end{array}\right]. $$
>
> 第二行要求 $0=1$，所以无解。

$Ax=0$ 称为**齐次线性方程组（homogeneous system）**。它总有零解，消元时右端也一直是零。它有非零解当且仅当存在自由变量，此时取一个非零的自由坐标即可。特别地，若 $m<n$，至多有 $m$ 个主元，必有自由变量和非零解。

> **例题62 求齐次方程组的全部解**
>
> 求 $x_1+3x_2+5x_3=0$、$2x_1+4x_2+6x_3=0$ 的通解，并给出一个非零解。
>
> $$ \left[\begin{array}{ccc|c}1&3&5&0\\2&4&6&0\end{array}\right] \xrightarrow{R_2\leftarrow R_2-2R_1} \left[\begin{array}{ccc|c}1&3&5&0\\0&-2&-4&0\end{array}\right]. $$
>
> 设 $x_3=t$，回代得 $x_2=-2t$、$x_1=t$。通解为 $x=t(1,-2,1)^{\mathsf T}$，$t\in\mathbb F$。取 $t=1$ 得一个非零解。

### 7.2 秩、主元与零空间的基
**Rank, Pivots and Bases of Null Spaces**

> **秩等于主元数**
>
> 矩阵 $A$ 的任一行阶梯形中的主元数都等于 $\operatorname{rank}A$。若 $A$ 有 $n$ 列和 $r$ 个主元，则 $Ax=0$ 有 $n-r$ 个自由变量，$\dim\ker A=n-r$。

> **证明秩等于主元数**
>
> 初等行变换可逆，变换后的每一行可以用原来的行线性表示，反向也成立，所以行空间保持不变。行阶梯形的非零行张成其行空间。若这些行有一个系数不全为零的线性关系，考察其中第一个系数非零的行所对应的主元列。前面的行系数为零，后面的行在该列的元素为零，只留下该系数乘以一个非零主元，矛盾。因此非零行线性无关，其数目等于行秩，也等于列秩。零空间的维数由秩—零度定理得到。

> **由自由变量构造零空间的基**
>
> 对 $Ax=0$ 消元后，依次令一个自由变量为 $1$、其余自由变量为 $0$，各回代一次。所得 $n-r$ 个解 $v_1,\ldots,v_{n-r}$ 构成 $\ker A$ 的基。若没有自由变量，$\ker A=\{0\}$，其基为空列表。

> **证明自由变量法**
>
> 将自由坐标写为 $t_1,\ldots,t_{n-r}$。齐次方程组的回代把每个主元变量表示为这些自由变量的线性组合，于是所有解都可写成 $x=\sum_j t_jv_j$。若 $\sum_j c_jv_j=0$，在第 $j$ 个自由坐标上，只有 $v_j$ 的该坐标为 $1$，其他基向量均为 $0$，所以 $c_j=0$。因此这些向量张成 $\ker A$ 且线性无关。

> **例题63 由同一次消元求秩和核的基**
>
> 对下列矩阵作行化简。先作 $R_2\leftarrow R_2-2R_1$，再将第二行乘以 $-1$，并作 $R_1\leftarrow R_1-R_2$。
>
> $$ A=\begin{pmatrix}1&2&1&1\\2&4&1&0\end{pmatrix} \longrightarrow\begin{pmatrix}1&2&1&1\\0&0&-1&-2\end{pmatrix} \longrightarrow\begin{pmatrix}1&2&0&-1\\0&0&1&2\end{pmatrix}. $$
>
> 主元在第 $1$、$3$ 列，故 $\operatorname{rank}A=2$，$\dim\ker A=4-2=2$。令自由变量 $x_2=s$、$x_4=t$。从 $x_1+2x_2-x_4=0$、$x_3+2x_4=0$ 得
>
> $$ x=s(-2,1,0,0)^{\mathsf T}+t(1,0,-2,1)^{\mathsf T},\qquad s,t\in\mathbb F. $$
>
> 两个方向向量构成 $\ker A$ 的基。

> **例题64 两行成比例时求核**
>
> 设 $A=\begin{pmatrix}1&1&2\\2&2&4\end{pmatrix}$。第二行减去第一行的两倍后成为零行。令 $x_2=s$、$x_3=t$，则 $x_1=-s-2t$，故
>
> $$ \ker A=\operatorname{span}\{(-1,1,0)^{\mathsf T},\,(-2,0,1)^{\mathsf T}\}. $$
>
> 两个向量构成核的基，所以 $\dim\ker A=2$，而 $\operatorname{rank}A=3-2=1$。

> **例题65 从核的条件推出满射**
>
> 设 $T\in\mathcal L(\mathbb F^4,\mathbb F^2)$，且 $\ker T=\{(x_1,x_2,x_3,x_4):x_1=5x_2,\ x_3=7x_4\}$。令 $x_2=s$、$x_4=t$，则核中的向量恰为
>
> $$ s(5,1,0,0)+t(0,0,7,1),\qquad s,t\in\mathbb F. $$
>
> 第 $2$、$4$ 个坐标保证这两个向量线性无关，因此它们是 $\ker T$ 的基，$\dim\ker T=2$。由秩—零度定理，$\dim\operatorname{range}T=4-2=2$，等于陪域的维数，所以 $T$ 满射。

### 7.3 非齐次方程组的通解
**Solutions of Nonhomogeneous Systems**

> **非齐次通解等于一个特解加上齐次通解**
>
> 若 $Ax_0=b$，则 $Ax=b$ 的解集为 $x_0+\ker A=\{x_0+v:v\in\ker A\}$。证明见第 3.6 节。

消元确认相容后，在 $[A\mid b]$ 的阶梯方程中把所有自由变量设为零，回代得一个特解 $x_0$。再用相同阶梯形的系数块解齐次系统 $Ax=0$，按第 7.2 节求基 $v_1,\ldots,v_{n-r}$。于是

$$
x=x_0+t_1v_1+\cdots+t_{n-r}v_{n-r},\qquad t_j\in\mathbb F.
$$

任意两个特解之差属于 $\ker A$，因此换一个特解得到的平移集合相同。若 $b\ne0$ 且方程组相容，解集是维数为 $n-r$ 的仿射空间。因 $A0=0\ne b$，这个解集不含原点。

> **例题66 从增广矩阵求特解与齐次方向**
>
> 设 $A=\begin{pmatrix}1&1&1\\1&-1&1\end{pmatrix}$、$b=(2,0)^{\mathsf T}$，求 $Ax=b$ 的通解。依次作 $R_2\leftarrow R_2-R_1$、$R_2\leftarrow-\frac12R_2$、$R_1\leftarrow R_1-R_2$，得到
>
> $$ \left[\begin{array}{ccc|c}1&1&1&2\\1&-1&1&0\end{array}\right] \longrightarrow \left[\begin{array}{ccc|c}1&0&1&1\\0&1&0&1\end{array}\right]. $$
>
> 令 $x_3=t$，则 $x_1=1-t$、$x_2=1$。所以通解为 $(1,1,0)^{\mathsf T}+t(-1,0,1)^{\mathsf T}$，$t\in\mathbb F$。第一个向量是特解，第二个向量构成 $\ker A$ 的基。

> **例题67 两个自由变量的非齐次系统**
>
> 解 $x_1+2x_2+x_3=3$、$2x_1+4x_2+2x_3=6$。第二个方程减去第一个的两倍得到 $0=0$。令 $x_2=s$、$x_3=t$，则 $x_1=3-2s-t$，从而
>
> $$ x=(3,0,0)^{\mathsf T}+s(-2,1,0)^{\mathsf T}+t(-1,0,1)^{\mathsf T}, \qquad s,t\in\mathbb F. $$
>
> $(3,0,0)^{\mathsf T}$ 是一个特解，另两个向量构成系数矩阵的零空间的基。

> **例题68 从阶梯方程直接写通解**
>
> 解 $x_1+x_2+x_3=3$、$x_2+x_3=1$，给出特解和对应齐次系统的基。设 $x_3=t$，第二式给出 $x_2=1-t$，代回第一式得 $x_1=2$。因此
>
> $$ x=(2,1,0)^{\mathsf T}+t(0,-1,1)^{\mathsf T},\qquad t\in\mathbb F. $$
>
> 特解可取 $(2,1,0)^{\mathsf T}$，$\ker A$ 的基可取 $(0,-1,1)^{\mathsf T}$。

### 7.4 秩与相容性
**Rank and Consistency**

> **用系数矩阵和增广矩阵的秩判断解的个数**
>
> 对 $A\in\mathbb F^{m\times n}$、$b\in\mathbb F^m$，$Ax=b$ 有解当且仅当 $\operatorname{rank}A=\operatorname{rank}[A\mid b]$。
>
> 1. $\operatorname{rank}A<\operatorname{rank}[A\mid b]$ 时，无解。
> 2. $\operatorname{rank}A=\operatorname{rank}[A\mid b]=n$ 时，有唯一解。
> 3. $\operatorname{rank}A=\operatorname{rank}[A\mid b]<n$ 时，有无穷多解，有 $n-\operatorname{rank}A$ 个自由变量。

> **证明相容性的秩判据**
>
> $Ax$ 遍历 $A$ 的列空间，故 $Ax=b$ 可解当且仅当 $b$ 属于该列空间。把 $b$ 加进去后，列空间变为 $\operatorname{range}A+\operatorname{span}\{b\}$，维数保持不变当且仅当 $b\in\operatorname{range}A$。相容时由回代判据，主元数等于 $n$ 即唯一解，主元数少于 $n$ 即有自由变量和无穷多解。
>
> 在 $[A\mid b]$ 的行阶梯形中，增广列出现主元恰好对应一条矛盾行。此时增广矩阵的秩比系数矩阵的秩大 $1$。

> **例题69 右端含参数的方程组**
>
> 对 $c\in\mathbb R$，解 $x_1+x_2=1$、$2x_1+2x_2=c$。
>
> $$ \left[\begin{array}{cc|c}1&1&1\\2&2&c\end{array}\right] \xrightarrow{R_2\leftarrow R_2-2R_1} \left[\begin{array}{cc|c}1&1&1\\0&0&c-2\end{array}\right]. $$
>
> 系数矩阵的秩为 $1$。若 $c\ne2$，增广矩阵的秩为 $2$，无解。若 $c=2$，两秩均为 $1$，令 $x_2=t$ 得 $x=(1,0)^{\mathsf T}+t(-1,1)^{\mathsf T}$，$t\in\mathbb R$。

> **例题70 系数与右端同时含参数**
>
> 对 $a,c\in\mathbb R$，判定 $x+y=1$、$x+ay=c$ 的解的个数。用第二式减去第一式，得 $x+y=1$ 和 $(a-1)y=c-1$。
>
> 1. $a\ne1$ 时，两秩均为 $2$，唯一解为 $y=(c-1)/(a-1)$、$x=1-y$。
> 2. $a=1$ 且 $c\ne1$ 时，第二行是矛盾行，两秩分别为 $1$、$2$，无解。
> 3. $a=1$ 且 $c=1$ 时，两秩均为 $1$，有无穷多解 $(x,y)=(1-t,t)$，$t\in\mathbb R$。

> **例题71 方程比未知数多**
>
> 对 $c\in\mathbb R$，解 $x=1$、$y=2$、$x+y=c$。先从第三行减去第一行，再减去第二行。
>
> $$ \left[\begin{array}{cc|c}1&0&1\\0&1&2\\1&1&c\end{array}\right] \longrightarrow \left[\begin{array}{cc|c}1&0&1\\0&1&2\\0&0&c-3\end{array}\right]. $$
>
> 系数矩阵的秩为 $2$。当 $c=3$ 时，增广矩阵的秩为 $2$，由前两行得到唯一解 $(1,2)$。当 $c\ne3$ 时，增广矩阵的秩为 $3$，无解。

## 易错点
**Common Pitfalls**

| 手写页 | 问题 | 订正／阅读提醒 | 对照位置 |
| --- | --- | --- | --- |
| 3 | $\mathbb C=\mathbb R^2$ 的含义 | 作为实向量空间可识别／同构；不是域相等 | 讲义第 1 章关于标量域；第 1.1 节 |
| 5 | 包含所有二次多项式的最小空间 | $\mathcal P_2$ 必须包含零多项式 | 讲义第 1 章 PDF p.51 |
| 7 | 合并式子空间判据 | 非空条件不可省略 | 讲义／教材 1.34 |
| 8 | 方程系数条件 | 不全为零与每个非零不同；约束数还要检查独立性 | 讲义第 1 章 PDF pp.52–54 |
| 10、13 | “最小子空间”表述 | 应加“包含指定的子空间／向量” | 1.40、2.6 |
| 12 | 候选补空间 $\{(a,b,b,a)\}$ | 与 $\{(x,x,y,y)\}$ 有非零交，不能作补空间 | 1.46；第 1.6 节 |
| 13 | span 被写成任意三元组 | 还须有 $z=x+y$ | 讲义第 2 章 PDF p.11 |
| 14 | $\mathcal P_m$ 的次数界 | 按课程约定为 $\deg p\le m$，包含零多项式 | 2.10–2.12 |
| 15–16 | 相关系数的条件 | 不全为零，不等于系数之和非零 | 2.17、2.19 |
| 15 | $\operatorname{span}\{a\}+\operatorname{span}\{b\}$ | 等于 $\operatorname{span}\{a,b\}$，一般不等于 $\operatorname{span}\{a+b\}$ | 1.36–1.40、2.4 |
| 18 | 同一向量的两份坐标不同 | 先看所选基；本例手写 $(1,2)$、讲义 $(2,5)$ 都正确 | 讲义第 2 章 PDF pp.53–54 |
| 18 | 补空间存在定理的假设 | $U$ 必须是子空间，$V$ 有限维 | 2.33 |
| 21 | 零向量与线性性 | $T0=0$ 只是必要条件，也不代表只有零映到零 | 讲义第 3 章 PDF pp.10–11；3.15 |
| 22 | 交换推出 $T=\lambda I$ | 须与每个 $S\in\mathcal L(V)$ 交换；需补证各基方向保持不变 | 讲义第 3 章 PDF pp.23–25 |
| 24 | nullity 与 rank 中文含义 | 零度／核维数与秩不可混称；基本定理需有限维定义域 | 3.21 |
| 24 | 单射当且仅当满射 | 需有限维、两端同维；一般线性映射不成立 | 3.21、3.22、3.24；教材 3D |
| 26 | $w=Av$ | 抽象空间中应明确两端相对坐标 | 3.31；讲义第 3 章 PDF pp.61–63 |
| 26 | “diagonal is the same” | 相同的是对角元之和，即 $\operatorname{tr}(AB)=\operatorname{tr}(BA)$ | 教材 8.49 |
| 27–28 | 分解中取“前 $r$ 列” | 应选列空间的基列；必要时先重排列 | 3.56–3.57 |
| 续稿 2 | 标准正交列是否一定给出旋转 | 正交矩阵还可能反转取向，原例的行列式为 $-1$ | 第 6.1 节，例题49 |
| 续稿 4–5 | 用实根或纯虚根判断旋转 | 实根也可出现在旋转矩阵中。纯虚根给出适当实基下的旋转与缩放块，是否保持标准长度要看矩阵本身 | 第 6.1、6.3 节 |

## 附录
**Appendix**

> **原稿与正文对照**
>
> **正文：** 第 1 章、第 2 章、第 3 章、第 4 章、第 3.10 节、第 6 章。

### A.1 RC1 抽象代数与子空间
**RC1 · Abstract Algebra and Subspaces**

课时 `0923`。正文见第 1.1、1.4 节。

1. **域（field）。** 加法与乘法均封闭，满足交换律、结合律及分配律。有加法单位元 $0$ 和乘法单位元 $1\ne0$。每个元素有加法逆元，每个非零元素有乘法逆元。若 $ab=0$ 且 $a\ne0$，两边乘 $a^{-1}$ 便得 $b=0$。
2. **域的特征（characteristic）。** 使 $m\cdot1=0$ 的最小正整数 $m$，其中 $m\cdot1$ 是把 $1$ 相加 $m$ 次。若无这样的正整数，特征是 $0$。若正特征 $m$ 可写成 $rs$，其中 $1<r,s<m$，则 $(r\cdot1)(s\cdot1)=0$，但两因子由 $m$ 的最小性都非零，矛盾。因此正特征必为素数。
3. **模 $n$ 的剩余类（residue classes）。** $[a]$ 表示整数 $a$ 模 $n$ 的类。对 $n\ge2$，$\mathbb Z/n\mathbb Z$ 是域当且仅当 $n$ 是素数。
   - 若 $n=rs$ 且 $1<r,s<n$，则 $[r][s]=[0]$，但两因子都非零。例如模 $6$ 有 $[2][3]=[0]$，故 $[2],[3]$ 都没有乘法逆元。
   - 若 $n$ 是素数，任取非零类 $[a]$。由 $\gcd(a,n)=1$，存在整数 $u,v$ 使 $ua+vn=1$，取剩余类得到 $[u][a]=[1]$。
   - $|\mathbb F|$ 记域中的元素个数。例如 $\mathbb F=\mathbb Z/2\mathbb Z=\{[0],[1]\}$ 时，$|\mathbb F|=2$，特征也是 $2$。
4. **四元数（quaternions）。** $a+bi+cj+dk$ 构成四维实向量空间 $\mathbb H$。乘法有 $ij=k$、$ji=-k$，非零元仍可逆，因此 $\mathbb H$ 是除环。

**子空间与齐次条件**

1. $U\subseteq V$ 时，沿用 $V$ 的加法和数乘。检查 $0\in U$，以及对 $u,v\in U$、$a\in\mathbb F$ 有 $au+v\in U$。
2. **齐次方程组。** 对 $Ax=0$，有 $A0=0$。若 $Au=Av=0$，则 $A(au+v)=aAu+Av=0$。所以解集是经过原点的子空间，可能是较低维的子空间，也可能在 $A=0$ 时等于整个定义域。
3. **函数空间的例子。** $[0,1]$ 上的连续函数、给定区间上的可导函数、满足 $f(0)=0$ 等齐次线性条件的函数、$\mathbb R$ 上的偶函数和奇函数，分别构成相应函数空间的子空间。用逐点加法和数乘检查这些条件是否保留。

### A.2 RC2 张成、线性无关与基
**RC2 · Span, Linear Independence and Bases**

给定坐标系后，$(x,y,z)$ 是三元组（tuple）。下图为标准坐标系的三个正交方向。正文见第 2.1、2.4、2.8 节。

![RC2 坐标轴示意](assets/notes/linear-algebra/linear-algebra-rc2-coordinate-axes.webp)

**线性组合与张成。** $\sum_{j=1}^m a_jv_j$ 是线性组合，所有这样的组合构成 $\operatorname{span}(v_1,\ldots,v_m)$。一组向量既线性无关又张成整个空间时，就是一组基。

**描述一个向量空间的三种方式**

1. 写成带条件的元组集合。例如 $U=\{(x,y,z)\in\mathbb R^3:z=x+y\}$。
2. 给出一组基。例如 $((1,0,1),(0,1,1))$ 是 $U$ 的一组基。
3. 写成一组向量的张成空间。例如 $U=\operatorname{span}\{(1,0,1),(0,1,1)\}$。生成族可以含有冗余项。

**从生成列表取一组基**

1. 从空列表 $B$ 开始，按顺序检查每个 $v_i$。
2. 若 $v_i\in\operatorname{span}B$，跳过。若 $v_i\notin\operatorname{span}B$，把它加到 $B$ 末尾。
3. 每步都保持 $B$ 线性无关，同时让 $\operatorname{span}B$ 等于所有已检查向量的张成空间。因此扫完列表后，$B$ 是原空间的一组基。

**加入一个向量。** 设 $v_1,\ldots,v_m$ 已经线性无关，则
$$
v_1,\ldots,v_m,w\text{ 线性无关}
\iff w\notin\operatorname{span}(v_1,\ldots,v_m).
$$

> **证明加入向量的判据**
>
> 若 $w$ 不在原列表的张成空间中，而 $\sum_j a_jv_j+bw=0$，则 $b\ne0$ 会导出 $w=-\sum_j(a_j/b)v_j$，矛盾。因此 $b=0$，再由原列表线性无关得所有 $a_j=0$。
>
> 若 $w=\sum_j a_jv_j$，则 $\sum_j a_jv_j-w=0$ 是非平凡关系，加入 $w$ 后线性相关。

### A.3 行列式复习
**Determinants Review**

对 $n$ 阶方阵 $A=(a_{ij})$，设 $S_n$ 为 $\{1,\ldots,n\}$ 的所有排列，$\operatorname{sgn}(\sigma)=(-1)^{\operatorname{inv}(\sigma)}$。行列式为
$$
\det A=\sum_{\sigma\in S_n}\operatorname{sgn}(\sigma)\prod_{i=1}^n a_{i,\sigma(i)}.
$$

以下按手稿第 53 页排列。正文见第 4.1、4.3 节。

1. **转置。** $A=\begin{pmatrix}1&3\\2&4\end{pmatrix}$ 时，$A^{\mathsf T}=\begin{pmatrix}1&2\\3&4\end{pmatrix}$。两者的行列式均为 $1\cdot4-2\cdot3=-2$。一般地，$\det(A^{\mathsf T})=\det A$。
2. **交换两行或两列，行列式变号。**

   $$
   \begin{vmatrix}1&3\\2&4\end{vmatrix}
   =-\begin{vmatrix}2&4\\1&3\end{vmatrix}.
   $$

3. **一行或一列的公因子可以提出。**

   $$
   \begin{vmatrix}1&3\\2&4\end{vmatrix}
   =2\begin{vmatrix}1&3\\1&2\end{vmatrix}.
   $$

   若两行或两列成比例，提出倍数后出现重复行或列，行列式为零。

4. **对单独的一行或一列可作线性拆分。**

   $$
   \begin{vmatrix}1&3\\2&4\end{vmatrix}
   =\begin{vmatrix}1&3\\2&2\end{vmatrix}
    +\begin{vmatrix}1&3\\0&2\end{vmatrix}.
   $$

5. **给一行加上另一行的倍数，行列式不变。** 对列同样成立。给第一行加上第二行的一半，拆分多出来的行，得到

   $$
   \begin{vmatrix}2&5\\2&4\end{vmatrix}
   =\begin{vmatrix}1&3\\2&4\end{vmatrix}
    +\begin{vmatrix}1&2\\2&4\end{vmatrix}
   =-2+0.
   $$

6. **三角矩阵取对角元的乘积。** 下三角矩阵沿第一行展开，上三角矩阵沿第一列展开。每次只留下左上角的元素和一个低一阶的同型行列式，归纳得到公式。例如

   $$
   \begin{vmatrix}
   1&0&0&0\\2&3&0&0\\4&5&6&0\\7&8&9&10
   \end{vmatrix}=1\cdot3\cdot6\cdot10=180.
   $$

   一般矩阵可以先三角化。先做 $R_2\leftarrow R_2-2R_1$、$R_3\leftarrow R_3-4R_1$，再做 $R_3\leftarrow R_3-3R_2$：

   $$
   \begin{vmatrix}2&1&1\\4&3&3\\8&7&9\end{vmatrix}
   =\begin{vmatrix}2&1&1\\0&1&1\\0&3&5\end{vmatrix}
   =\begin{vmatrix}2&1&1\\0&1&1\\0&0&2\end{vmatrix}=4.
   $$

7. **全体元素变号。** 从 $-A$ 的每一行提出 $-1$，得 $\det(-A)=(-1)^n\det A$。对实矩阵，$\operatorname{sgn}(\det(-A))=(-1)^n\operatorname{sgn}(\det A)$。

### A.4 矩阵运算、初等变换与求逆
**Matrix Operations, Elementary Operations and Inversion**

#### 加法、数乘、乘法与转置

1. **加法。** 同尺寸矩阵逐项相加，有 $A+B=B+A$、$(A+B)+C=A+(B+C)$。手稿的算例为

   $$
   \begin{pmatrix}1&2\\3&6\end{pmatrix}
   +\begin{pmatrix}1&3\\2&4\end{pmatrix}
   =\begin{pmatrix}2&5\\5&10\end{pmatrix}.
   $$

2. **数乘。** $(\lambda\mu)A=\lambda(\mu A)$、$(\lambda+\mu)A=\lambda A+\mu A$、$\lambda(A+B)=\lambda A+\lambda B$。
3. **乘法。** 左矩阵的第 $i$ 行配右矩阵的第 $j$ 列，得到 $(AB)_{ij}=\sum_k a_{ik}b_{kj}$。例如

   $$
   \begin{pmatrix}1&2&3\\4&5&6\end{pmatrix}
   \begin{pmatrix}1&2&3&4\\2&3&4&5\\3&4&5&6\end{pmatrix}
   =\begin{pmatrix}14&20&26&32\\32&47&62&77\end{pmatrix}.
   $$

   例如第一行第二列为 $1\cdot2+2\cdot3+3\cdot4=20$。矩阵乘法通常不交换。在运算有定义时，

   $$
   \begin{aligned}
   (AB)C&=A(BC),&\lambda(AB)&=(\lambda A)B=A(\lambda B),\\
   A(B+C)&=AB+AC,&(B+C)A&=BA+CA.
   \end{aligned}
   $$

4. **特殊矩阵。** 零矩阵是加法单位元，$I_n=\operatorname{diag}(1,\ldots,1)$ 是乘法单位矩阵，$\lambda I_n$ 是标量矩阵。
5. **转置。** 逐行改为逐列。例如

   $$
   A=\begin{pmatrix}1&2&0\\3&-1&1\end{pmatrix},
   \qquad A^{\mathsf T}=\begin{pmatrix}1&3\\2&-1\\0&1\end{pmatrix}.
   $$

   有 $(A^{\mathsf T})^{\mathsf T}=A$、$(A+B)^{\mathsf T}=A^{\mathsf T}+B^{\mathsf T}$、$(\lambda A)^{\mathsf T}=\lambda A^{\mathsf T}$、$(AB)^{\mathsf T}=B^{\mathsf T}A^{\mathsf T}$。

#### 初等行变换与求逆

对方阵 $A$，只做初等行变换，并在 $I$ 上同步记录同样的步骤。若
$$
(A\mid I)\longrightarrow(I\mid B),
$$
则全套行变换对应左乘某个可逆矩阵 $P$，因此 $PA=I$、$PI=B$，得到 $B=P=A^{-1}$。若左块无法化为 $I$，则 $A$ 不可逆。也可用 $\det A\ne0$ 判定可逆。

#### 从基向量的像写出矩阵

若 $T(e_1)=(2,3)^{\mathsf T}$、$T(e_2)=(4,5)^{\mathsf T}$，则把两列按基的次序并排，得到
$$
A=\begin{pmatrix}2&4\\3&5\end{pmatrix},\qquad
A\binom{x}{y}=x\binom{2}{3}+y\binom{4}{5}=\binom{2x+4y}{3x+5y}.
$$

先做 $A$ 再做 $B$ 时，$B(Av)=(BA)v$。手稿的二阶逐项展开是
$$
\begin{pmatrix}a&b\\c&d\end{pmatrix}
\begin{pmatrix}e&f\\g&h\end{pmatrix}
=\begin{pmatrix}ae+bg&af+bh\\ce+dg&cf+dh\end{pmatrix}.
$$

#### 用行列变换求秩

允许同时使用初等行变换与列变换。将一个非零项换到左上角，缩放为 $1$，消去所在行、列的其余项，再对余下的子块重复。最后得到 $\begin{pmatrix}I_r&0\\0&0\end{pmatrix}$，其秩为 $r$。每一步都是左乘或右乘可逆矩阵，因而保持秩。

#### 余子式、代数余子式与伴随矩阵

按手稿的次序，先划去某行某列，再给剩下的行列式加上位置符号。对
$$
A=\begin{pmatrix}1&2&3\\4&5&6\\7&8&9\end{pmatrix},
\qquad
\text{符号表}=\begin{pmatrix}+&-&+\\-&+&-\\+&-&+\end{pmatrix},
$$
划去第 $2$ 行、第 $3$ 列，得到余子式 $M_{23}=\begin{vmatrix}1&2\\7&8\end{vmatrix}=8-14=-6$。该位置取负号，所以 $C_{23}=(-1)^{2+3}M_{23}=6$。

1. **拉普拉斯展开。** 沿第 $i$ 行，$\det A=\sum_j a_{ij}C_{ij}$。沿第 $j$ 列，$\det A=\sum_i a_{ij}C_{ij}$。展开后每项只需计算低一阶的行列式。
2. **伴随矩阵法求逆。** 将代数余子式矩阵 $C=(C_{ij})$ 转置成 $\operatorname{adj}(A)=C^{\mathsf T}$。对可逆方阵，$A^{-1}=\operatorname{adj}(A)/\det A$。恒等式的按元素证明见第 4.3 节。

### A.5 正交性、谱定理与转置复习
**Review of Orthogonality, the Spectral Theorem and Transposition**

以下按续稿第 5 页的顺序汇总，内积均指实标准内积 $\langle x,y\rangle=x^{\mathsf T}y$。

| 概念 | 条件或写法 | 几何或运算意义 |
| --- | --- | --- |
| 正交矩阵 | 实方阵 $Q$ 满足 $Q^{\mathsf T}=Q^{-1}$ | 保持长度和夹角。在平面上，$\det Q=1$ 为旋转，$\det Q=-1$ 为轴反射。 |
| 对角矩阵 | $\Lambda=\operatorname{diag}(\lambda_1,\ldots,\lambda_n)$ | 每个坐标独立乘以对应的 $\lambda_i$。 |
| 正交对角化 | 实方阵 $A$ 满足 $A^{\mathsf T}=A$，当且仅当 $A=Q\Lambda Q^{\mathsf T}$，其中 $Q$ 正交、$\Lambda$ 为实对角矩阵 | 可取一组两两正交的单位特征向量作为坐标轴，沿各轴独立伸缩。 |
| 非实特征值 | 实矩阵的 $a\pm bi$（$b\ne0$）成共轭对，在其不变平面的适当实基下给出 $\begin{pmatrix}a&-b\\b&a\end{pmatrix}$ | 该块是旋转加缩放。若 $a=0$，旋转角是 $\pm90^\circ$，缩放因子为 $\lvert b\rvert$。对正交矩阵，缩放因子为 $1$，例如例题51。 |
| 转置与伴随 | $A\in\mathbb R^{m\times n}$ 时，$(A^{\mathsf T})_{ji}=A_{ij}$ | 在内积中把作用从第一个向量移到第二个向量，$\langle Ax,y\rangle=\langle x,A^{\mathsf T}y\rangle$。 |

正交对角化时，先求各特征空间，再在各空间内部选标准正交基，把基向量依次作为 $Q$ 的列，并在 $\Lambda$ 的对角线上按同一顺序填入特征值。

> **证明伴随恒等式与乘积转置**
>
> 手稿用分量验证伴随恒等式。对 $x\in\mathbb R^n$、$y\in\mathbb R^m$，
> $$ (Ax)^{\mathsf T}y =\sum_{i=1}^{m}\sum_{j=1}^{n}a_{ij}x_jy_i =\sum_{j=1}^{n}x_j\sum_{i=1}^{m}a_{ij}y_i =x^{\mathsf T}(A^{\mathsf T}y). $$
> 对可相乘的 $A,B$，先将 $A$ 移到右侧，再将 $B$ 移到右侧，得到 $\langle ABx,y\rangle=\langle x,B^{\mathsf T}A^{\mathsf T}y\rangle$，故 $(AB)^{\mathsf T}=B^{\mathsf T}A^{\mathsf T}$。这里的伴随是内积意义下的映射，伴随矩阵 $\operatorname{adj}(A)$ 的定义见第 4.3 节。

## 参考资料
**References**

> **书目与链接**
> - Sheldon Axler, *Linear Algebra Done Right*, 4th ed.

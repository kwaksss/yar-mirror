# 테스트 골격

필요한 블록만 골라 쓴다. `{ }` 부분을 채운다.
본문은 `// given`, `// when`, `// then`으로 나눈다.
준비할 것이 없으면 `// given`을 생략한다.
실행과 검증을 떼기 어려우면 `// when, then`으로 합친다.

## A. 서비스, 유틸 테스트(Mockito, 스프링 없음)

예시: `SpotServiceTest`

```java
@ExtendWith(MockitoExtension.class)
class {업무}ServiceTest {

    @Mock
    private {업무}Repository {repository필드명};

    private {업무}Service service;

    @BeforeEach
    void setUp() {
        service = new {업무}Service({repository필드명} /* , 고정 Clock 등 */);
    }

    @Test
    void {업무행위}_{조건}_{결과}() {
        // given
        when({repository필드명}.{메서드}(any())).thenReturn({돌려줄 값});

        // when
        {반환타입} actual = service.{서비스메서드}({입력});

        // then
        assertThat(actual.{필드}()).isEqualTo({기대값});
    }

    @Test
    void {업무행위}_{조건}_{예외클래스}이_발생한다() {
        // given
        when({repository필드명}.findById({id})).thenReturn(Optional.empty());

        // when, then
        assertThatThrownBy(() -> service.{서비스메서드}({입력}))
                .isInstanceOf({예외클래스}.class);
    }

    @Test
    void {업무행위}_{조건}_조회하지_않는다() {
        // when
        service.{서비스메서드}({입력});

        // then: 부르지 않는 경로에는 when을 걸지 않는다(strict 모드가 미사용 스텁을 실패시킴)
        verify({협력자}, never()).{메서드}(any());
    }
}
```

## B. 컨트롤러 계약 테스트(@WebMvcTest)

예시: `SpotControllerContractTest`.
JSON 단언은 모바일 계약이다. 근거 없이 완화하지 않는다.

```java
@WebMvcTest({업무}Controller.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class})
class {업무}ControllerContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private {업무}Service service;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void {업무행위}_{조건}_{결과}() throws Exception {
        // given
        when(service.{메서드}(any())).thenReturn({돌려줄 값});

        // when
        ResultActions result = mockMvc.perform(get("{URL}")
                .with(authentication({인증 토큰})));

        // then
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$.{필드}").value({기대값}));
    }

    @Test
    void {업무행위}_로그인하지_않았으면_401을_돌려준다() throws Exception {
        // when, then
        mockMvc.perform(get("{URL}"))
                .andExpect(status().isUnauthorized());
    }
}
```

## C. mobile Jest 테스트

예시: `mobile/src/api/client.test.ts`.
`it` 문구는 `_` 대신 띄어쓰기를 쓴다.

```ts
describe('{대상 모듈 또는 함수}', () => {
  it('{업무행위} {조건} {결과}', async () => {
    // given
    const {입력} = {값};

    // when
    const actual = await {함수}({입력});

    // then
    expect(actual).toEqual({기대값});
  });
});
```
